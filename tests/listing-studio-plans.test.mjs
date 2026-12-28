// Listing Studio plans, prices and checkout. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STUDIO_PLANS, COMING_SOON, annualTotal, getStudioPlan, studioLineItem } from '../lib/listing-studio-plans.ts';

test('approved prices, and Stripe charges exactly what the page shows', () => {
  assert.deepEqual(STUDIO_PLANS.map((p) => [p.id, p.monthlyPrice, annualTotal(p)]), [['starter_agent', 29, 288], ['agent', 79, 792], ['elite', 149, 1488]]);
  for (const p of STUDIO_PLANS) {
    const m = studioLineItem(p, 'monthly').price_data;
    const y = studioLineItem(p, 'annual').price_data;
    assert.deepEqual([m.unit_amount, m.recurring.interval], [p.monthlyPrice * 100, 'month']);
    assert.deepEqual([y.unit_amount, y.recurring.interval], [p.annualPrice * 1200, 'year']);
  }
  assert.equal(getStudioPlan('founding_elite'), undefined);
});

test('plans never list features that are not built', () => {
  const sold = JSON.stringify(STUDIO_PLANS.map((p) => p.features));
  assert.ok(!/flyer|landing|video|seat|analytics|luxury|directory/i.test(sold), sold);
  assert.ok(COMING_SOON.length >= 4);
});

test('checkout takes the plan, never a price, from the browser; webhook reads it back', () => {
  const co = readFileSync('app/api/listing-studio/create-checkout/route.ts', 'utf8');
  assert.ok(co.includes('line_items: [studioLineItem(plan, interval)]'));
  assert.ok(!/priceId/.test(co));
  assert.equal((co.match(/listing_studio_plan: plan\.id/g) || []).length, 2);
  assert.ok(co.includes("listing_studio_status === 'active'"), 'one plan at a time');
  assert.ok(co.includes('/requestor-dashboard/listing-studio?checkout=success'));
  const hook = readFileSync('app/api/stripe-webhook/route.ts', 'utf8');
  assert.equal((hook.match(/getStudioPlan\(subscription\.metadata\?\.listing_studio_plan\)/g) || []).length, 2);
});
