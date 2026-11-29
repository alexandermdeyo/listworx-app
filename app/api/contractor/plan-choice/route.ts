import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getRequestUser } from '@/lib/server/require-admin';
import { normalizePlan } from '@/lib/membership/admin-plan';

export const dynamic = 'force-dynamic';

/**
 * The membership a contractor picks before filling out the application.
 * Stored on their login (auth user metadata), so it needs no table and is
 * set before their contractor profile exists. Picking a plan grants nothing:
 * access still comes from the subscriptions table after approval or payment.
 */
export async function POST(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const plan = normalizePlan(body.plan);
  if (!plan) return NextResponse.json({ error: 'Choose Network, Growth or Business Pro.' }, { status: 400 });
  const db = createSupabaseAdminClient();
  const { data: existing } = await db.auth.admin.getUserById(user.id);
  const { error } = await db.auth.admin.updateUserById(user.id, {
    user_metadata: { ...(existing.user?.user_metadata || {}), chosen_plan: plan, chosen_plan_at: new Date().toISOString() },
  });
  if (error) return NextResponse.json({ error: 'Could not save your plan. Please try again.' }, { status: 500 });
  return NextResponse.json({ ok: true, plan });
}
