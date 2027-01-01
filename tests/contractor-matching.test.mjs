// Owner rule (Jan 1 2027): membership never affects who gets referred. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findMatchedContractors } from '../lib/contractor-matching.ts';

const PLANS = [null, 'Network', 'Growth', 'Business Pro', 'Basic Partner', 'Preferred Partner', 'Elite Partner', 'elite'];

/** Just enough of the Supabase client for the matcher. */
function fakeDb(profiles) {
  const tables = {
    contractor_counties: profiles.map((p) => ({ contractor_id: p.id })),
    contractor_categories: profiles.map((p) => ({ contractor_id: p.id, category_id: 'cat' })),
    contractor_profiles: profiles,
  };
  return {
    from(t) {
      const q = { select: () => q, eq: () => q, in: () => q, then: (ok, bad) => Promise.resolve({ data: tables[t], error: null }).then(ok, bad) };
      return q;
    },
  };
}
const match = (profiles, job) => findMatchedContractors(fakeDb(profiles), { countyId: 'c', categoryIds: ['cat'], jobRequestId: job });
const pros = (tiers, refs = () => 0) => tiers.map((subscription_tier, i) => ({ id: `pro-${i}`, company_name: `Pro ${i}`, subscription_tier, total_referrals_received: refs(i) }));

test('changing plans never changes who is picked or in what order', async () => {
  for (let j = 0; j < 200; j++) {
    const free = await match(pros(PLANS.map(() => null)), `job-${j}`);
    const mixed = await match(pros(PLANS), `job-${j}`);
    const flipped = await match(pros([...PLANS].reverse()), `job-${j}`);
    assert.equal(free.length, 3);
    assert.deepEqual(mixed.map((c) => [c.id, c.score]), free.map((c) => [c.id, c.score]));
    assert.deepEqual(flipped.map((c) => c.id), free.map((c) => c.id));
  }
});

test('the rotation gives every plan a fair share', async () => {
  const picks = {};
  for (let j = 0; j < 4000; j++) for (const c of await match(pros(PLANS), `request-${j}`)) picks[c.id] = (picks[c.id] || 0) + 1;
  const fair = (4000 * 3) / PLANS.length;
  for (let i = 0; i < PLANS.length; i++) assert.ok(Math.abs(picks[`pro-${i}`] - fair) < fair * 0.1, `${PLANS[i]}: ${picks[`pro-${i}`]} of about ${fair}`);
});

test('contractors with many referrals still wait their turn, whatever they pay', async () => {
  const got = await match(pros(['Business Pro', null, null, null], (i) => (i === 0 ? 100 : 0)), 'job');
  assert.ok(!got.some((c) => c.id === 'pro-0'));
});

test('no plan list promises referral priority', () => {
  for (const f of ['app/contractor-dashboard/SubscriptionSection.tsx', 'app/contractor-dashboard/types.ts', 'lib/tiers-config.ts']) {
    assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /priority (referral )?(placement|positioning)|top of rotation|top spot|shown before members/i, f);
  }
});

test('Terms, Privacy and FAQ say matching is by area, not by plan', () => {
  const page = (f) => readFileSync(new URL(`../app/${f}/page.tsx`, import.meta.url), 'utf8');
  for (const f of ['terms', 'privacy', 'faq']) assert.doesNotMatch(page(f), /tier weighting|priority weighting|exactly 3|rotation/i, f);
  assert.match(page('terms'), /up to 3 contractors for the trade you need, based on area/);
});
