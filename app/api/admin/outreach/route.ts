import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { cleanFilters, createDraftCampaign, findRecipients, renderOutreachEmail, sentToday } from '@/lib/server/outreach';
import { dailyLimit, unknownMergeFields } from '@/lib/outreach';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** GET -> campaigns with counts. GET ?id= -> one campaign, its recipients and a preview of the first email. */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const id = request.nextUrl.searchParams.get('id');
  const today = { sent: await sentToday(db), limit: dailyLimit(process.env.OUTREACH_DAILY_LIMIT) };

  if (!id) {
    const { data: campaigns, error } = await db.from('outreach_campaigns').select('id, name, subject, status, created_by, created_at, approved_at').order('created_at', { ascending: false }).limit(100);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const ids = (campaigns || []).map((c) => c.id);
    const { data: msgs } = ids.length ? await db.from('outreach_messages').select('campaign_id, status').in('campaign_id', ids) : { data: [] as any[] };
    const counts: Record<string, Record<string, number>> = {};
    for (const m of msgs || []) {
      counts[m.campaign_id] ||= {};
      counts[m.campaign_id][m.status] = (counts[m.campaign_id][m.status] || 0) + 1;
    }
    const [{ data: contacts }] = await Promise.all([db.from('contractor_contacts').select('trade, city').limit(5000)]);
    const uniq = (k: string) => Array.from(new Set((contacts || []).map((r: any) => r[k]).filter(Boolean))).sort();
    return NextResponse.json({ campaigns: (campaigns || []).map((c) => ({ ...c, counts: counts[c.id] || {} })), today, options: { trades: uniq('trade'), cities: uniq('city') } });
  }

  const { data: campaign } = await db.from('outreach_campaigns').select('*').eq('id', id).maybeSingle();
  if (!campaign) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
  const { data: messages } = await db.from('outreach_messages').select('id, contact_id, to_email, to_name, company, status, error, sent_at, unsubscribe_token').eq('campaign_id', id).order('company');
  const first = (messages || [])[0];
  let preview = null;
  if (first) {
    const { data: contact } = first.contact_id ? await db.from('contractor_contacts').select('contact_person, business_name, trade, city').eq('id', first.contact_id).maybeSingle() : { data: null };
    const r = renderOutreachEmail(campaign, contact || { contact_person: first.to_name, business_name: first.company }, first.unsubscribe_token);
    preview = { to: first.to_email, subject: r.subject, html: r.html, text: r.text };
  }
  return NextResponse.json({
    campaign,
    messages: (messages || []).map(({ unsubscribe_token, ...m }) => m),
    preview,
    unknownFields: unknownMergeFields(`${campaign.subject}\n${campaign.body_template}`),
    today,
  });
}

/**
 * POST actions (admin only):
 *  { action: 'count', filters }                          -> how many would be emailed, and why others are left out
 *  { action: 'create', name, subject, body, filters }    -> draft campaign (nothing sent)
 *  { action: 'update', id, name?, subject?, body? }      -> edit a draft
 *  { action: 'remove', id, message_id }                  -> take one recipient off a draft
 *  { action: 'approve', id, expected }                   -> Alex approves the whole batch; messages are queued for sending
 *  { action: 'cancel', id }                              -> stops a draft or sending campaign; queued messages are not sent
 *  { action: 'retry', id }                               -> puts failed messages back in the queue
 */
export async function POST(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const b = await request.json().catch(() => ({}));
  const now = new Date().toISOString();

  try {
    if (b.action === 'count') {
      const { recipients, skipped, matched } = await findRecipients(db, cleanFilters(b.filters));
      return NextResponse.json({ count: recipients.length, skipped, matched });
    }

    if (b.action === 'create') {
      const name = String(b.name || '').trim() || 'Untitled campaign';
      const subject = String(b.subject || '').trim();
      const body = String(b.body || '').trim();
      if (!subject || !body) return NextResponse.json({ error: 'Add a subject and a message.' }, { status: 400 });
      const result = await createDraftCampaign(db, { name, subject, body, filters: cleanFilters(b.filters), createdBy: 'admin' });
      return NextResponse.json(result);
    }

    const { data: campaign } = await db.from('outreach_campaigns').select('id, status').eq('id', b.id).maybeSingle();
    if (!campaign) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });

    if (b.action === 'update') {
      if (campaign.status !== 'draft') return NextResponse.json({ error: 'Only drafts can be edited.' }, { status: 400 });
      const upd: any = { updated_at: now };
      if (typeof b.name === 'string') upd.name = b.name.trim() || 'Untitled campaign';
      if (typeof b.subject === 'string') upd.subject = b.subject.trim();
      if (typeof b.body === 'string') upd.body_template = b.body.trim();
      if (upd.subject === '' || upd.body_template === '') return NextResponse.json({ error: 'Subject and message cannot be empty.' }, { status: 400 });
      await db.from('outreach_campaigns').update(upd).eq('id', b.id);
      return NextResponse.json({ ok: true });
    }

    if (b.action === 'remove') {
      if (campaign.status !== 'draft') return NextResponse.json({ error: 'Recipients can only be removed from a draft.' }, { status: 400 });
      await db.from('outreach_messages').delete().eq('id', b.message_id).eq('campaign_id', b.id).eq('status', 'draft');
      return NextResponse.json({ ok: true });
    }

    if (b.action === 'approve') {
      if (campaign.status !== 'draft') return NextResponse.json({ error: 'This campaign was already approved or cancelled.' }, { status: 400 });
      const { count } = await db.from('outreach_messages').select('id', { count: 'exact', head: true }).eq('campaign_id', b.id).eq('status', 'draft');
      if (!count) return NextResponse.json({ error: 'This campaign has no recipients.' }, { status: 400 });
      if (Number(b.expected) !== count) return NextResponse.json({ error: `The recipient count changed to ${count}. Reload and check before approving.` }, { status: 409 });
      const { data: c2 } = await db.from('outreach_campaigns').update({ status: 'sending', approved_by: adminId, approved_at: now, updated_at: now }).eq('id', b.id).eq('status', 'draft').select('id').maybeSingle();
      if (!c2) return NextResponse.json({ error: 'This campaign was already approved.' }, { status: 409 });
      await db.from('outreach_messages').update({ status: 'queued' }).eq('campaign_id', b.id).eq('status', 'draft');
      return NextResponse.json({ ok: true, queued: count });
    }

    if (b.action === 'cancel') {
      if (!['draft', 'sending'].includes(campaign.status)) return NextResponse.json({ error: 'This campaign is already finished.' }, { status: 400 });
      await db.from('outreach_campaigns').update({ status: 'cancelled', updated_at: now }).eq('id', b.id);
      await db.from('outreach_messages').update({ status: 'skipped', error: 'campaign cancelled' }).eq('campaign_id', b.id).in('status', ['draft', 'queued']);
      return NextResponse.json({ ok: true });
    }

    if (b.action === 'retry') {
      const { count } = await db.from('outreach_messages').update({ status: 'queued', error: null }, { count: 'exact' }).eq('campaign_id', b.id).eq('status', 'failed');
      if (count) await db.from('outreach_campaigns').update({ status: 'sending', updated_at: now }).eq('id', b.id).in('status', ['sending', 'done']);
      return NextResponse.json({ ok: true, requeued: count || 0 });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Something went wrong.' }, { status: 500 });
  }
}
