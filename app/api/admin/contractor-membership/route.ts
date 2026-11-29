import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { sendBadgeKitEmailOnce } from '@/lib/server/badge-kit-email';
import { decideAdminPlan, normalizePlan, PLAN_TIER_NAMES } from '@/lib/membership/admin-plan';
import { tierIdFromName, type MembershipTierId } from '@/lib/membership/benefits';

export const dynamic = 'force-dynamic';

type PlanInfo = {
  plan: MembershipTierId | null;
  planName: string | null;
  source: 'stripe' | 'admin' | 'free' | null;
  status: string | null;
  endsAt: string | null;
  chosenPlan: MembershipTierId | null;
  adminNote: string | null;
};

const tierName = (row: any) => (Array.isArray(row?.tiers) ? row.tiers[0]?.name : row?.tiers?.name) || null;

/** GET ?ids=a,b,c -> each contractor's current plan and the plan they picked when applying. */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const ids = (request.nextUrl.searchParams.get('ids') || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 500);
  if (!ids.length) return NextResponse.json({ plans: {} });
  const db = createSupabaseAdminClient();
  const [{ data: subs }, { data: profiles }] = await Promise.all([
    db.from('subscriptions').select('*, tiers(name)').in('contractor_id', ids),
    db.from('contractor_profiles').select('id, user_id').in('id', ids),
  ]);
  const chosen = new Map<string, MembershipTierId | null>();
  await Promise.all(
    (profiles || []).map(async (p: any) => {
      if (!p.user_id) return;
      const { data } = await db.auth.admin.getUserById(p.user_id);
      chosen.set(p.id, normalizePlan(data.user?.user_metadata?.chosen_plan));
    }),
  );
  const plans: Record<string, PlanInfo> = {};
  for (const id of ids) {
    const row: any = (subs || []).find((s: any) => s.contractor_id === id);
    const plan = row ? tierIdFromName(tierName(row)) : null;
    plans[id] = {
      plan,
      planName: plan ? PLAN_TIER_NAMES[plan] : tierName(row),
      source: !row ? null : row.stripe_subscription_id ? 'stripe' : row.admin_granted ? 'admin' : plan === 'network' ? 'free' : null,
      status: row?.status || null,
      endsAt: row?.admin_granted ? row?.current_period_end || null : null,
      chosenPlan: chosen.get(id) || null,
      adminNote: row?.admin_note || null,
    };
  }
  return NextResponse.json({ plans });
}

/** POST { contractorId, plan, activate, endsAt?, note } -> set the plan, and activate if asked. */
export async function POST(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json();
    const contractorId = String(body.contractorId || '');
    const plan = normalizePlan(body.plan);
    const activate = body.activate === true;
    const note = String(body.note || '').trim().slice(0, 500);
    const endsAt = body.endsAt ? new Date(body.endsAt) : null;
    if (endsAt && (Number.isNaN(endsAt.getTime()) || endsAt.getTime() < Date.now())) {
      return NextResponse.json({ error: 'The end date must be in the future.' }, { status: 400 });
    }
    if (!contractorId) return NextResponse.json({ error: 'Missing contractor.' }, { status: 400 });

    const db = createSupabaseAdminClient();
    const [{ data: profile }, { data: existing }] = await Promise.all([
      db.from('contractor_profiles').select('id, company_name, partner_status, archived').eq('id', contractorId).maybeSingle(),
      db.from('subscriptions').select('*, tiers(name)').eq('contractor_id', contractorId).maybeSingle(),
    ]);
    if (!profile) return NextResponse.json({ error: 'Contractor not found.' }, { status: 404 });

    const stripePaidPlan =
      existing?.stripe_subscription_id && String(existing.status || '').toLowerCase() === 'active'
        ? tierIdFromName(tierName(existing))
        : null;
    const decision = decideAdminPlan({ plan, activate, partnerStatus: profile.partner_status, archived: profile.archived, stripePaidPlan, note });
    if (!decision.ok) return NextResponse.json({ error: decision.error }, { status: 400 });

    const { data: tierRow } = await db.from('tiers').select('id').eq('name', PLAN_TIER_NAMES[plan!]).maybeSingle();
    if (!tierRow) return NextResponse.json({ error: `The ${PLAN_TIER_NAMES[plan!]} plan was not found.` }, { status: 500 });

    const now = new Date().toISOString();
    if (!stripePaidPlan) {
      const row: Record<string, unknown> = {
        contractor_id: contractorId,
        tier_id: tierRow.id,
        status: 'active',
        stripe_subscription_id: null,
        billing_period: 'monthly',
        current_period_start: now,
        current_period_end: decision.adminGranted && endsAt ? endsAt.toISOString() : null,
        cancel_at_period_end: false,
        admin_granted: decision.adminGranted,
        admin_note: note,
        updated_at: now,
      };
      const { error } = await db.from('subscriptions').upsert(row, { onConflict: 'contractor_id' });
      if (error) {
        const missingColumn = /admin_(granted|note)/.test(error.message || '');
        return NextResponse.json(
          { error: missingColumn ? 'The admin-plan database update has not been applied yet.' : `Could not save the plan: ${error.message}` },
          { status: 500 },
        );
      }
    }

    if (decision.activate) {
      const { error } = await db.from('contractor_profiles').update({ partner_status: 'active', updated_at: now }).eq('id', contractorId);
      if (error) return NextResponse.json({ error: `Plan saved, but activation failed: ${error.message}` }, { status: 500 });
    }

    await db.from('audit_logs').insert({
      user_id: adminId,
      action: 'admin_membership_change',
      table_name: 'subscriptions',
      record_id: contractorId,
      changes: {
        plan,
        activated: decision.activate,
        admin_granted: decision.adminGranted,
        ends_at: endsAt?.toISOString() || null,
        previous_plan: tierIdFromName(tierName(existing)),
        previous_status: profile.partner_status,
        note,
      },
      created_at: now,
    });

    const finalStatus = decision.activate ? 'active' : profile.partner_status;
    const email = finalStatus === 'active' ? await sendBadgeKitEmailOnce(db, contractorId) : null;

    return NextResponse.json({
      ok: true,
      plan,
      partnerStatus: finalStatus,
      welcomeEmail: email?.status || null,
      message: `${profile.company_name || 'Contractor'} is ${finalStatus === 'active' ? 'active' : String(finalStatus)} on ${PLAN_TIER_NAMES[plan!]}.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Could not update the membership.' }, { status: 500 });
  }
}
