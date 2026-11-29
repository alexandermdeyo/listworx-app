/**
 * Rules for an administrator setting a contractor's plan or activating them
 * from the CRM, and for the plan a contractor picks before applying.
 * Framework-free so it can be unit tested.
 */
import type { MembershipTierId } from './benefits';

export const PLAN_TIER_NAMES: Record<MembershipTierId, string> = {
  network: 'Network',
  growth: 'Growth',
  business_pro: 'Business Pro',
};

export const PAID_PLANS: MembershipTierId[] = ['growth', 'business_pro'];

export function normalizePlan(value: unknown): MembershipTierId | null {
  const v = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (v === 'network' || v === 'free') return 'network';
  if (v === 'growth') return 'growth';
  if (v === 'business_pro' || v === 'pro') return 'business_pro';
  return null;
}

export const isPaidPlan = (plan: MembershipTierId | null | undefined) => !!plan && PAID_PLANS.includes(plan);

/** Statuses an admin may activate from. Removed, rejected and cancelled need a fresh application. */
const ADMIN_ACTIVATABLE = ['applied', 'under_review', 'approved', 'paused', 'suspended', 'active'];

export type AdminPlanDecision =
  | { ok: true; activate: boolean; adminGranted: boolean }
  | { ok: false; error: string };

/**
 * Can the admin give this contractor this plan (and optionally activate them)?
 * A contractor billed by Stripe keeps their Stripe plan: changing it here would
 * not change what Stripe charges, so the admin is pointed to Stripe instead.
 */
export function decideAdminPlan(input: {
  plan: MembershipTierId | null;
  activate: boolean;
  partnerStatus: string | null | undefined;
  archived: boolean | null | undefined;
  stripePaidPlan: MembershipTierId | null;
  note: string | null | undefined;
}): AdminPlanDecision {
  if (!input.plan) return { ok: false, error: 'Choose Network, Growth or Business Pro.' };
  if (!String(input.note || '').trim()) return { ok: false, error: 'Add a short note saying why.' };
  if (input.archived === true) return { ok: false, error: 'This contractor is archived. Restore them first.' };
  if (input.stripePaidPlan && input.stripePaidPlan !== input.plan) {
    return {
      ok: false,
      error: `This contractor pays for ${PLAN_TIER_NAMES[input.stripePaidPlan]} through Stripe. Change or cancel it in Stripe (or have them use Manage Billing) so their bill matches.`,
    };
  }
  const status = String(input.partnerStatus || '').toLowerCase();
  if (input.activate && !ADMIN_ACTIVATABLE.includes(status)) {
    return { ok: false, error: `A contractor who is "${status || 'unknown'}" needs to apply again before they can be activated.` };
  }
  return {
    ok: true,
    activate: input.activate && status !== 'active',
    // Network is free for everyone; only paid plans given by hand need the grant flag.
    adminGranted: isPaidPlan(input.plan) && !input.stripePaidPlan,
  };
}

/**
 * What approval does with the plan the contractor picked when they applied.
 * - Free Network picked: approve and activate in one step.
 * - Paid plan already paid in Stripe: approve and activate.
 * - Paid plan picked but not paid yet: approve only; they finish payment.
 * - No plan on file (older applications): approve only, as before.
 */
export function activationOnApproval(input: {
  chosenPlan: MembershipTierId | null;
  hasActivePaidSubscription: boolean;
}): 'activate_network' | 'activate_paid' | 'approve_only' {
  if (input.hasActivePaidSubscription) return 'activate_paid';
  if (input.chosenPlan === 'network') return 'activate_network';
  return 'approve_only';
}
