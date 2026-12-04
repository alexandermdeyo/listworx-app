import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getRequestUser } from '@/lib/server/require-admin';
import { getOnboardingRow, loadChecklist, updateOnboarding } from '@/lib/server/onboarding';
import { getFirstVisitSection } from '@/lib/first-visit';

function withTour(result: Awaited<ReturnType<typeof loadChecklist>>) {
  if (!result) return null;
  return {
    ...result.checklist,
    tourStatus: result.onboarding?.tour_status ?? null,
    sectionsSeen: Object.keys(result.onboarding?.sections_seen || {}),
  };
}

export const dynamic = 'force-dynamic';

async function getContractor(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return null;
  const db = createSupabaseAdminClient();
  const { data } = await db.from('contractor_profiles').select('id, partner_status').eq('user_id', user.id).maybeSingle();
  return data ? { db, contractor: data } : null;
}

/** GET: the signed-in contractor's setup checklist. */
export async function GET(request: NextRequest) {
  const ctx = await getContractor(request);
  if (!ctx) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const result = await loadChecklist(ctx.db, ctx.contractor.id);
  if (!result) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  return NextResponse.json(withTour(result));
}

/** POST { action }: record the checklist items a contractor confirms himself. */
export async function POST(request: NextRequest) {
  const ctx = await getContractor(request);
  if (!ctx) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const { action, section } = await request.json().catch(() => ({}));
  const now = new Date().toISOString();

  let fields: Record<string, unknown>;
  if (action === 'section_seen') {
    if (!getFirstVisitSection(String(section))) return NextResponse.json({ error: 'Unknown section.' }, { status: 400 });
    const row = await getOnboardingRow(ctx.db, ctx.contractor.id);
    const seen = row?.sections_seen || {};
    if (seen[section]) return NextResponse.json({ ok: true });
    fields = { sections_seen: { ...seen, [section]: now } };
  } else if (action === 'confirm_trades') fields = { trades_confirmed_at: now };
  else if (action === 'tour_finished' || action === 'tour_skipped') {
    fields = { tour_status: action === 'tour_finished' ? 'finished' : 'skipped', tour_status_at: now };
  } else if (action === 'confirm_badge' || action === 'unconfirm_badge') {
    if (!['approved', 'active'].includes(String(ctx.contractor.partner_status))) {
      return NextResponse.json({ error: 'The website badge is available once your account is approved.' }, { status: 403 });
    }
    fields = { badge_confirmed_at: action === 'confirm_badge' ? now : null };
  } else return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });

  const { error } = await updateOnboarding(ctx.db, ctx.contractor.id, fields as any);
  if (error) return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 500 });
  const result = await loadChecklist(ctx.db, ctx.contractor.id);
  return NextResponse.json(withTour(result));
}
