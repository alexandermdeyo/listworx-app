import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getPartnerViewer } from '@/lib/server/partner-access';
import { cleanPartnerEdit, isPartnerLive, summarizeClicks } from '@/lib/partners/rules';
import { notifyAdmin, brandedEmail, detailRows, BASE_URL } from '@/lib/server/notify';

export const dynamic = 'force-dynamic';

async function loadPartner(db: ReturnType<typeof createSupabaseAdminClient>, id: string) {
  const [{ data: p }, { data: priv }] = await Promise.all([
    db.from('promo_partners').select('id, name, logo_url, link_url, is_visible, is_featured, partner_type, description, category, member_perk, starts_at, ends_at').eq('id', id).maybeSingle(),
    db.from('promo_partner_private').select('perk_code, contact_name, contact_email').eq('partner_id', id).maybeSingle(),
  ]);
  return p ? { ...p, perk_code: priv?.perk_code || null, contact_name: priv?.contact_name || null, contact_email: priv?.contact_email || null } : null;
}

/** GET ?id= -> the partner's listing, click report and pending changes. */
export async function GET(request: NextRequest) {
  const viewer = await getPartnerViewer(request);
  if (!viewer) return NextResponse.json({ error: 'Sign in' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const wanted = request.nextUrl.searchParams.get('id');
  let ids = viewer.partnerIds;
  if (viewer.isAdmin && wanted) ids = [wanted];
  const id = wanted && ids.includes(wanted) ? wanted : ids[0];
  if (!id) return NextResponse.json({ error: 'No partner linked to this login.' }, { status: 404 });

  const partner = await loadPartner(db, id);
  if (!partner) return NextResponse.json({ error: 'Partner not found.' }, { status: 404 });

  // Last 12 months of clicks, paged so large counts are complete.
  const since = new Date();
  since.setMonth(since.getMonth() - 12);
  const rows: any[] = [];
  for (let from = 0; from < 50000; from += 1000) {
    const { data } = await db
      .from('promo_partner_clicks')
      .select('placement, clicked_at, contractor_id')
      .eq('partner_id', id)
      .gte('clicked_at', since.toISOString())
      .order('clicked_at', { ascending: false })
      .range(from, from + 999);
    rows.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const { data: edits } = await db
    .from('promo_partner_edits')
    .select('id, changes, status, admin_note, created_at, reviewed_at')
    .eq('partner_id', id)
    .order('created_at', { ascending: false })
    .limit(10);
  const names = viewer.partnerIds.length > 1
    ? (await db.from('promo_partners').select('id, name').in('id', viewer.partnerIds)).data || []
    : [];

  return NextResponse.json(
    { partner: { ...partner, is_live: isPartnerLive(partner) }, clicks: summarizeClicks(rows), edits: edits || [], others: names },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

/** POST { partnerId, changes } -> send listing changes to ListWorx for approval. */
export async function POST(request: NextRequest) {
  const viewer = await getPartnerViewer(request);
  if (!viewer) return NextResponse.json({ error: 'Sign in' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const partnerId = String(body.partnerId || '');
  if (!viewer.partnerIds.includes(partnerId) && !viewer.isAdmin) return NextResponse.json({ error: 'Not your listing.' }, { status: 403 });
  const db = createSupabaseAdminClient();
  const current = await loadPartner(db, partnerId);
  if (!current) return NextResponse.json({ error: 'Partner not found.' }, { status: 404 });
  const changes = cleanPartnerEdit(body.changes || {}, current as any);
  if (!changes) return NextResponse.json({ error: 'Nothing changed.' }, { status: 400 });

  const { data: pending } = await db.from('promo_partner_edits').select('id').eq('partner_id', partnerId).eq('status', 'pending');
  if ((pending || []).length >= 3) {
    return NextResponse.json({ error: 'You have changes waiting for review. We will look at them soon.' }, { status: 429 });
  }
  const { error } = await db.from('promo_partner_edits').insert({ partner_id: partnerId, submitted_by: viewer.userId, changes });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await notifyAdmin(
    `ListWorx: ${current.name} sent listing changes for review`,
    brandedEmail({
      kicker: 'Admin, partners',
      title: 'Partner listing changes to review',
      body: `<p>${current.name} asked to update their partner listing.</p>${detailRows(Object.entries(changes).map(([k, v]) => [k.replace('_', ' '), String(v ?? '(cleared)')]))}`,
      ctaLabel: 'Review in Partners',
      ctaHref: `${BASE_URL}/admin/crm/partners`,
    }),
  ).catch(() => {});
  return NextResponse.json({ ok: true, message: 'Sent. ListWorx reviews changes before they go live, usually within a business day.' });
}
