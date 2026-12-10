import type { SupabaseClient } from '@supabase/supabase-js';
import { brandedEmail, esc, BASE_URL } from '@/lib/server/notify';
import { sendEmail } from '@/lib/send-email';
import { OWNER_EMAIL } from '@/lib/server/call-tracker';
import {
  OUTREACH_POSTAL_ADDRESS,
  SIGN_OFF,
  TARGETABLE_STATUSES,
  dailyLimit,
  ineligibleReason,
  outreachFooterText,
  renderTemplate,
  startOfCentralDay,
} from '@/lib/outreach';

type Db = SupabaseClient<any>;

export type OutreachFilters = {
  trades?: string[];
  cities?: string[];
  statuses?: string[];
  contact_ids?: string[];
  skipInvited?: boolean;
  skipEmailedBefore?: boolean;
  limit?: number;
};

const CONTACT_COLS = 'id, business_name, contact_person, trade, city, email, handling_status, contractor_profile_id, contractor_application_id, already_invited';

export function cleanFilters(f: any): OutreachFilters {
  const list = (v: any) => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean).slice(0, 200) : undefined);
  const statuses = (list(f?.statuses) || ['not_contacted']).filter((s) => (TARGETABLE_STATUSES as readonly string[]).includes(s));
  return {
    trades: list(f?.trades),
    cities: list(f?.cities),
    statuses: statuses.length ? statuses : ['not_contacted'],
    contact_ids: list(f?.contact_ids),
    skipInvited: f?.skipInvited !== false,
    skipEmailedBefore: f?.skipEmailedBefore !== false,
    limit: Math.min(500, Math.max(1, Number(f?.limit) || 50)),
  };
}

async function allRows(build: (from: number) => any) {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from);
    if (error) throw new Error(error.message);
    out.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

/** Contacts that match the filters and may be emailed, plus a tally of why others were left out. */
export async function findRecipients(db: Db, filters: OutreachFilters) {
  const [suppressedRows, emailedRows, contacts] = await Promise.all([
    allRows((from) => db.from('email_suppressions').select('email').range(from, from + 999)),
    allRows((from) => db.from('outreach_messages').select('to_email').in('status', ['queued', 'sending', 'sent']).range(from, from + 999)),
    allRows((from) => {
      let q = db.from('contractor_contacts').select(CONTACT_COLS).order('business_name');
      if (filters.contact_ids?.length) q = q.in('id', filters.contact_ids);
      else {
        if (filters.trades?.length) q = q.in('trade', filters.trades);
        if (filters.cities?.length) q = q.in('city', filters.cities);
        q = q.in('handling_status', filters.statuses || ['not_contacted']);
      }
      return q.range(from, from + 999);
    }),
  ]);
  const suppressed = new Set(suppressedRows.map((r) => String(r.email).toLowerCase()));
  const emailedBefore = new Set(emailedRows.map((r) => String(r.to_email).toLowerCase()));
  const skipped: Record<string, number> = {};
  const seen = new Set<string>();
  const eligible: any[] = [];
  for (const c of contacts) {
    let why = ineligibleReason(c, { suppressed, emailedBefore, skipInvited: !!filters.skipInvited, skipEmailedBefore: !!filters.skipEmailedBefore });
    const email = String(c.email || '').trim().toLowerCase();
    if (!why && seen.has(email)) why = 'same email as another contact';
    if (why) { skipped[why] = (skipped[why] || 0) + 1; continue; }
    seen.add(email);
    eligible.push(c);
  }
  const limit = filters.limit || 50;
  if (eligible.length > limit) skipped[`over the limit of ${limit}`] = eligible.length - limit;
  return { recipients: eligible.slice(0, limit), skipped, matched: contacts.length };
}

/** Creates a draft campaign and its draft messages. Nothing is sent. */
export async function createDraftCampaign(db: Db, input: { name: string; subject: string; body: string; filters: OutreachFilters; createdBy: 'admin' | 'mia' }) {
  const { recipients, skipped, matched } = await findRecipients(db, input.filters);
  const { data: campaign, error } = await db
    .from('outreach_campaigns')
    .insert({ name: input.name, subject: input.subject, body_template: input.body, filters: input.filters, created_by: input.createdBy, status: 'draft' })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  if (recipients.length) {
    const rows = recipients.map((c) => ({
      campaign_id: campaign.id,
      contact_id: c.id,
      to_email: String(c.email).trim().toLowerCase(),
      to_name: c.contact_person || null,
      company: c.business_name || null,
      status: 'draft',
    }));
    const { error: e2 } = await db.from('outreach_messages').insert(rows);
    if (e2) throw new Error(e2.message);
  }
  return { id: campaign.id as string, recipients: recipients.length, skipped, matched };
}

export const unsubscribeUrl = (token: string) => `${BASE_URL}/api/outreach/unsubscribe?t=${token}`;

/** The exact email one contact gets. */
export function renderOutreachEmail(campaign: { subject: string; body_template: string }, contact: { contact_person?: string | null; business_name?: string | null; trade?: string | null; city?: string | null }, token: string) {
  const subject = renderTemplate(campaign.subject, contact);
  const body = renderTemplate(campaign.body_template, contact).trim();
  const unsub = unsubscribeUrl(token);
  const paragraphs = body.split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px;">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const html = brandedEmail({
    kicker: 'ListWorx',
    title: subject,
    preheader: body.slice(0, 120),
    body: paragraphs + `<p style="margin:26px 0 0;">Alex Deyo<br><span style="color:#5A6575;">Founder and Owner, ListWorx</span></p>`,
    footerExtra: `<span style="color:#A9B4C4;">${esc(OUTREACH_POSTAL_ADDRESS)}</span><br>You're getting this because your business is listed publicly as a home service contractor in Middle Tennessee. <a href="${unsub}" style="color:#FFFFFF;text-decoration:underline;">Unsubscribe</a>`,
  });
  const text = `${body}\n\n${SIGN_OFF}${outreachFooterText(unsub)}`;
  const headers = { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
  return { subject, html, text, headers };
}

export async function sentToday(db: Db) {
  const { count } = await db
    .from('outreach_messages')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'sent')
    .gte('sent_at', new Date(startOfCentralDay()).toISOString());
  return count || 0;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Sends up to `max` queued messages of an approved campaign. Each message is claimed (queued -> sending)
 * before it goes out, so two runs can never send the same email twice. Stops at the daily limit.
 */
export async function sendBatch(db: Db, campaignId: string, max = 25) {
  const { data: campaign } = await db.from('outreach_campaigns').select('id, subject, body_template, status').eq('id', campaignId).maybeSingle();
  if (!campaign) throw new Error('Campaign not found.');
  if (campaign.status !== 'sending') return { sent: 0, failed: 0, remaining: 0, stopped: `This campaign is ${campaign.status}.` };

  const limit = dailyLimit(process.env.OUTREACH_DAILY_LIMIT);
  let room = limit - (await sentToday(db));
  let sent = 0;
  let failed = 0;
  let stopped: string | null = null;
  const started = Date.now();

  const { data: queued } = await db.from('outreach_messages').select('id').eq('campaign_id', campaignId).eq('status', 'queued').order('created_at').limit(max);
  for (const { id } of queued || []) {
    if (room <= 0) { stopped = `Daily limit of ${limit} outreach emails reached. The rest stay queued; press Send again tomorrow.`; break; }
    if (Date.now() - started > 45000) break;
    const { data: claimed } = await db.from('outreach_messages').update({ status: 'sending' }).eq('id', id).eq('status', 'queued').select('id, to_email, contact_id, unsubscribe_token').maybeSingle();
    if (!claimed) continue;
    const email = String(claimed.to_email).toLowerCase();
    const [{ data: sup }, { data: contact }] = await Promise.all([
      db.from('email_suppressions').select('email').eq('email', email).maybeSingle(),
      claimed.contact_id ? db.from('contractor_contacts').select('contact_person, business_name, trade, city, handling_status').eq('id', claimed.contact_id).maybeSingle() : Promise.resolve({ data: null } as any),
    ]);
    if (sup || contact?.handling_status === 'do_not_contact') {
      await db.from('outreach_messages').update({ status: 'skipped', error: 'unsubscribed before sending' }).eq('id', id);
      continue;
    }
    const { subject, html, text, headers } = renderOutreachEmail(campaign, contact || {}, claimed.unsubscribe_token);
    try {
      const res: any = await sendEmail({ to: email, subject, html, text, replyTo: OWNER_EMAIL, headers });
      const now = new Date().toISOString();
      await db.from('outreach_messages').update({ status: 'sent', sent_at: now, resend_id: res?.id || null, error: null }).eq('id', id);
      if (claimed.contact_id) {
        await db.from('contact_emails').insert({ contact_id: claimed.contact_id, to_email: email, subject, body_text: text, resend_id: res?.id || null, sent_at: now });
        const upd: any = { last_touch_at: now };
        if (contact?.handling_status === 'not_contacted') upd.handling_status = 'contacted';
        await db.from('contractor_contacts').update(upd).eq('id', claimed.contact_id);
      }
      sent++;
      room--;
    } catch (err: any) {
      await db.from('outreach_messages').update({ status: 'failed', error: String(err?.message || err).slice(0, 500) }).eq('id', id);
      failed++;
    }
    await sleep(600); // stay under Resend's default rate limit
  }

  const { count: remaining } = await db.from('outreach_messages').select('id', { count: 'exact', head: true }).eq('campaign_id', campaignId).eq('status', 'queued');
  if (!remaining) await db.from('outreach_campaigns').update({ status: 'done', updated_at: new Date().toISOString() }).eq('id', campaignId).eq('status', 'sending');
  return { sent, failed, remaining: remaining || 0, stopped };
}

/** Puts an email on the never-email list and marks the contact Do not contact. */
export async function suppress(db: Db, email: string, reason = 'unsubscribed') {
  const e = email.trim().toLowerCase();
  await db.from('email_suppressions').upsert({ email: e, reason }, { onConflict: 'email', ignoreDuplicates: true });
  await db.from('contractor_contacts').update({ handling_status: 'do_not_contact', updated_at: new Date().toISOString() }).ilike('email', e.replace(/([\\%_])/g, '\\$1'));
  await db.from('outreach_messages').update({ status: 'skipped', error: 'unsubscribed' }).eq('to_email', e).in('status', ['draft', 'queued']);
}
