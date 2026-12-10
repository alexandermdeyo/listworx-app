import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getToolboxViewer } from '@/lib/server/toolbox-access';
import { isPartnerLive, servesContractorArea, sortForContractor } from '@/lib/partners/rules';

export const dynamic = 'force-dynamic';

/**
 * GET /api/contractor/partners - partners for the Supplier Partners tab.
 * Member discount codes are only sent to active, signed-in contractors
 * (and admins); everyone else sees the perk description without the code.
 */
export async function GET(request: NextRequest) {
  const viewer = await getToolboxViewer(request);
  if (!viewer.signedIn) return NextResponse.json({ error: 'Sign in' }, { status: 401 });
  const db = createSupabaseAdminClient();

  let trades: string[] = [];
  let countyIds: string[] = [];
  let active = viewer.isAdmin;
  if (viewer.contractorId) {
    const [{ data: cats }, { data: profile }, { data: counties }] = await Promise.all([
      db.from('contractor_categories').select('categories(name)').eq('contractor_id', viewer.contractorId),
      db.from('contractor_profiles').select('partner_status, archived').eq('id', viewer.contractorId).maybeSingle(),
      db.from('contractor_counties').select('county_id').eq('contractor_id', viewer.contractorId),
    ]);
    countyIds = (counties || []).map((r: any) => String(r.county_id));
    trades = (cats || []).map((r: any) => (Array.isArray(r.categories) ? r.categories[0]?.name : r.categories?.name)).filter(Boolean);
    active = active || (profile?.partner_status === 'active' && profile?.archived !== true);
  }

  const { data } = await db
    .from('promo_partners')
    .select('id, name, logo_url, link_url, is_visible, is_featured, display_order, partner_type, description, category, member_perk, trades, county_ids, starts_at, ends_at');
  // Only partners that serve this contractor's counties (partners with no counties serve everywhere).
  const live = (data || []).filter((p: any) => isPartnerLive(p) && servesContractorArea(p.county_ids, countyIds));
  const codes = new Map<string, string>();
  if (active && live.length) {
    const { data: priv } = await db.from('promo_partner_private').select('partner_id, perk_code').in('partner_id', live.map((p: any) => p.id));
    for (const r of priv || []) if (r.perk_code) codes.set(r.partner_id, r.perk_code);
  }
  const partners = sortForContractor(live, trades).map((p: any) => ({
    id: p.id,
    name: p.name,
    logo_url: p.logo_url,
    has_link: Boolean(p.link_url),
    is_featured: Boolean(p.is_featured),
    partner_type: p.partner_type,
    description: p.description,
    category: p.category || 'Other',
    member_perk: p.member_perk,
    perk_code: codes.get(p.id) || null,
    matchesTrade: p.matchesTrade,
  }));
  return NextResponse.json({ partners, active }, { headers: { 'Cache-Control': 'private, no-store' } });
}
