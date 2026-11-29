import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getToolboxViewer } from '@/lib/server/toolbox-access';
import { dashboardTools, tierHasDocLogo, tierHasPaidTools, tradesFromCategories } from '@/lib/toolbox/registry';

export const dynamic = 'force-dynamic';

/**
 * GET /api/toolbox/tools - the tools for the dashboard Toolbox tab, with locks decided on the
 * server from the verified membership. Trade tools (cleaning) are flagged as recommended for
 * contractors in that trade.
 */
export async function GET(request: NextRequest) {
  const viewer = await getToolboxViewer(request);
  if (!viewer.signedIn) return NextResponse.json({ error: 'Sign in' }, { status: 401 });
  let trades: string[] = [];
  if (viewer.contractorId) {
    const { data } = await createSupabaseAdminClient().from('contractor_categories').select('categories(name)').eq('contractor_id', viewer.contractorId);
    const names = (data || []).map((r: any) => (Array.isArray(r.categories) ? r.categories[0]?.name : r.categories?.name)).filter(Boolean);
    trades = tradesFromCategories(names);
  }
  const tools = dashboardTools(viewer).map((t) => ({
    slug: t.slug,
    title: t.title,
    summary: t.summary,
    kind: t.kind,
    audience: t.audience,
    access: t.access,
    locked: t.locked,
    trade: t.trade || null,
    recommended: Boolean(t.trade && trades.includes(t.trade)),
  }));
  return NextResponse.json(
    { tools, paid: tierHasPaidTools(viewer.tier) || viewer.isAdmin, logoOnPdfs: tierHasDocLogo(viewer.tier) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
