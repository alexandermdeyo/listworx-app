import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PARTNER_COST_CENTS, parsePartnerPay, partnerCostFor } from '../lib/server/media-partner-pay.ts';
import { partnerPayState, partnerTotals } from '../lib/media/partner-owed.ts';
import { MEDIA_SERVICES } from '../lib/media/catalog.ts';

test('every package sold online is Kevin\'s price plus 20%', () => {
  assert.deepEqual(Object.keys(PARTNER_COST_CENTS).sort(), MEDIA_SERVICES.map((m) => m.code).sort());
  for (const m of MEDIA_SERVICES) assert.equal(m.priceCents, Math.round(PARTNER_COST_CENTS[m.code] * 1.2), m.code);
  assert.equal(partnerCostFor('drone_photo'), null);
});

test('his cost never reaches a customer', () => {
  const files = [];
  const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) && files.push(p); });
  ['app', 'components', 'lib'].forEach(walk);
  const users = files.filter((f) => readFileSync(f, 'utf8').includes('server/media-partner-pay'));
  assert.deepEqual(users.sort(), ['app/api/admin/media/orders/[id]/route.ts', 'app/api/media/checkout/route.ts']);
  const mine = readFileSync('app/api/media/my-orders/route.ts', 'utf8');
  assert.ok(!mine.includes('partner_') && !/select\(\s*['"`]\*/.test(mine), 'customer order list names its columns');
});

test('owed: due after delivery, upcoming before, nothing when unpaid or canceled at $0', () => {
  const o = (fulfillment_status, extra = {}) => ({ payment_status: 'paid', fulfillment_status, partner_cost_cents: 39500, ...extra });
  assert.equal(partnerPayState(o('confirmed')), 'upcoming');
  assert.equal(partnerPayState(o('delivered')), 'due');
  assert.equal(partnerPayState(o('completed', { partner_paid_on: '2027-01-05' })), 'paid');
  assert.equal(partnerPayState(o('canceled', { partner_cost_cents: 0 })), 'none');
  assert.equal(partnerPayState(o('canceled', { partner_cost_cents: 10000 })), 'due');
  assert.equal(partnerPayState(o('delivered', { payment_status: 'pending' })), 'none');
  assert.deepEqual(partnerTotals([o('delivered'), o('confirmed'), o('completed', { partner_paid_on: '2027-01-05' })]), { due: 39500, upcoming: 39500, paid: 39500 });
});

test('the form takes dollars, needs a real date to mark paid, and clears the date when unchecked', () => {
  assert.deepEqual(parsePartnerPay({ amount: '$1,395.50', paid: true, paid_on: '2027-01-05', note: ' Check 104 ' }).patch, { partner_cost_cents: 139550, partner_paid_on: '2027-01-05', partner_paid_note: 'Check 104' });
  assert.deepEqual(parsePartnerPay({ amount: '395', paid: false, paid_on: '2027-01-05', note: 'x' }).patch, { partner_cost_cents: 39500, partner_paid_on: null, partner_paid_note: null });
  for (const bad of [{ amount: '' }, { amount: 'abc' }, { amount: '-5' }, { amount: '395', paid: true, paid_on: '2027-02-30' }, { amount: '0', paid: true, paid_on: '2027-01-05' }]) assert.equal(parsePartnerPay(bad).ok, false, JSON.stringify(bad));
});
