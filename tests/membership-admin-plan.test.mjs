// Admin plan changes, plan picked when applying, and activation on approval. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decideAdminPlan, activationOnApproval, normalizePlan, isPaidPlan } from '../lib/membership/admin-plan.ts';
import { currentMembership } from '../lib/membership/benefits.ts';

const base = { plan: 'growth', activate: true, partnerStatus: 'approved', archived: false, stripePaidPlan: null, note: 'comp for launch' };

test('plan names normalize, and only Growth and Business Pro are paid', () => {
  assert.equal(normalizePlan('Network'), 'network');
  assert.equal(normalizePlan('free'), 'network');
  assert.equal(normalizePlan('Business Pro'), 'business_pro');
  assert.equal(normalizePlan('elite'), null);
  assert.equal(isPaidPlan('network'), false);
  assert.equal(isPaidPlan('growth'), true);
});

test('admin can give a plan and activate an approved contractor', () => {
  assert.deepEqual(decideAdminPlan(base), { ok: true, activate: true, adminGranted: true });
  assert.deepEqual(decideAdminPlan({ ...base, plan: 'network' }), { ok: true, activate: true, adminGranted: false });
  assert.deepEqual(decideAdminPlan({ ...base, partnerStatus: 'active' }), { ok: true, activate: false, adminGranted: true });
  assert.equal(decideAdminPlan({ ...base, partnerStatus: 'applied' }).ok, true);
});

test('admin plan changes need a note, a real plan, and a live contractor', () => {
  assert.equal(decideAdminPlan({ ...base, note: '  ' }).ok, false);
  assert.equal(decideAdminPlan({ ...base, plan: null }).ok, false);
  assert.equal(decideAdminPlan({ ...base, archived: true }).ok, false);
  assert.equal(decideAdminPlan({ ...base, partnerStatus: 'removed' }).ok, false);
  assert.equal(decideAdminPlan({ ...base, partnerStatus: 'rejected' }).ok, false);
});

test('a Stripe-billed plan is not changed from the CRM, but can still be activated', () => {
  const r = decideAdminPlan({ ...base, plan: 'business_pro', stripePaidPlan: 'growth' });
  assert.equal(r.ok, false);
  assert.match(r.error, /Stripe/);
  assert.deepEqual(decideAdminPlan({ ...base, stripePaidPlan: 'growth' }), { ok: true, activate: true, adminGranted: false });
});

test('approval activates free Network picks and paid applicants, otherwise approves only', () => {
  assert.equal(activationOnApproval({ chosenPlan: 'network', hasActivePaidSubscription: false }), 'activate_network');
  assert.equal(activationOnApproval({ chosenPlan: 'growth', hasActivePaidSubscription: true }), 'activate_paid');
  assert.equal(activationOnApproval({ chosenPlan: 'growth', hasActivePaidSubscription: false }), 'approve_only');
  assert.equal(activationOnApproval({ chosenPlan: null, hasActivePaidSubscription: false }), 'approve_only');
});

test('an admin-granted paid plan counts until its end date; an ungranted one without Stripe does not', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  assert.equal(currentMembership([{ status: 'active', tier_name: 'Growth', admin_granted: true }], now), 'growth');
  assert.equal(currentMembership([{ status: 'active', tier_name: 'Growth', admin_granted: false }], now), null);
  assert.equal(currentMembership([{ status: 'active', tier_name: 'Business Pro', admin_granted: true, current_period_end: '2026-11-30T00:00:00Z' }], now), null);
  assert.equal(currentMembership([{ status: 'active', tier_name: 'Network' }], now), 'network');
});

test('applicants may pay for a plan before approval; add-ons still need approval', () => {
  const src = readFileSync(new URL('../app/api/create-checkout-session/route.ts', import.meta.url), 'utf8');
  assert.match(src, /applyingForPlan = !isAddOn && !isFounderActivation && \['applied', 'under_review'\]/);
});

test('payment alone never activates an applicant (approval does)', async () => {
  const { activationAfterPayment } = await import('../lib/billing/subscription-record.ts');
  assert.equal(activationAfterPayment('applied').activate, false);
  assert.equal(activationAfterPayment('approved').activate, true);
});
