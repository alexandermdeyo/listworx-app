import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEAL_DEFAULTS, analyzeDeal, balanceAfter, priceThatWorks, waysToBuy } from '../lib/toolbox/deal.ts';

const near = (a, b, t = 0.5) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
const zero = Object.fromEntries(['price', 'rent', 'otherIncome', 'taxes', 'insurance', 'hoa', 'utilities', 'repairs', 'arv', 'stBalance', 'stPayment', 'stCash', 'leasePay', 'leaseFee'].map((k) => [k, 0]));
const deal = (o) => ({ ...zero, ...Object.fromEntries(Object.entries(DEAL_DEFAULTS).map(([k, v]) => [k, Number(v)])), ...o });
const w = (d, id) => waysToBuy(d).find((x) => x.id === id);
const duplex = deal({ price: 200000, units: 2, rent: 2600, taxes: 2400, insurance: 1800 });

test('bank loan by hand', () => {
  // 2,470 collected, 494 in percent costs, 350 fixed => 1,626 NOI. $160,000 at 8% for 30 years = 1,174.02.
  const x = w(duplex, 'bank');
  near(x.monthly, 451.98); near(x.cashIn, 44000); near(x.roi, 12.33, 0.05); near(x.dscr, 1.385, 0.001);
  assert.equal(x.pass, true);
  const v = analyzeDeal(duplex).value;
  assert.equal(v.call, 'good'); near(v.noiYear, 19512); near(v.maxPayment, 1355);
});
test('creative options by hand', () => {
  const s = w(duplex, 'seller'); // 180,000 at 5% for 30 years = 966.28
  near(s.monthly, 1626 - 966.28); near(s.cashIn, 24000);
  near(balanceAfter(180000, 5, 30, 5), 165291, 5);
  assert.equal(balanceAfter(1000, 5, 5, 5), 0);
  const p = w(duplex, 'private'); near(p.monthly, 1626 - 200000 * 0.1 / 12); assert.equal(p.pass, false);
  const pt = w(duplex, 'partner'); near(pt.monthly, 225.99); assert.equal(pt.roi, null); assert.equal(pt.cashIn, 0);
  assert.equal(w(duplex, 'subject').ready, false);
  const st = w({ ...duplex, stBalance: 150000, stPayment: 850, stCash: 10000 }, 'subject'); // 40,000 at 5% for 10 years = 424.26
  near(st.monthly, 1626 - 850 - 424.26); near(st.cashIn, 14000);
  assert.match(w({ ...duplex, stBalance: 250000, stPayment: 1500 }, 'subject').detail, /owes more/);
  const l = w({ ...duplex, leasePay: 1400, leaseFee: 3000 }, 'lease'); near(l.monthly, 2470 - 494 - 1400); near(l.cashIn, 3000);
  const r = w({ ...duplex, price: 100000, repairs: 30000, arv: 200000 }, 'refi'); near(r.cashIn, 0); assert.equal(r.roi, null); // 135,000 in, 150,000 out
});
test('flip and wholesale by hand', () => {
  const d = deal({ price: 120000, repairs: 30000, arv: 260000, taxes: 1200, insurance: 1200 });
  // In: 120,000 + 2,400 + 33,000 + 1,200 + 8,262 interest + 2,754 points = 167,616. Sells for 239,200 after costs.
  const f = w(d, 'flip'); near(f.profit, 71584); near(f.roi, 42.7, 0.05); assert.equal(f.pass, true);
  const a = w(d, 'assign'); near(a.profit, 260000 * 0.7 - 33000 - 1200 - 120000); assert.equal(a.pass, true);
});
test('the call: creative, lower price, or pass', () => {
  const c = analyzeDeal({ ...duplex, price: 240000 }).value;
  assert.equal(c.call, 'creative'); assert.equal(c.best.creative, true);
  const noCreative = { ...duplex, price: 240000, sfRate: 12, plRate: 14, partnerPct: 90 };
  const l = analyzeDeal(noCreative).value;
  assert.equal(l.call, 'lower'); assert.ok(l.target < 240000 && l.target > 200000);
  assert.ok(waysToBuy(noCreative, l.target).find((x) => x.id === 'bank').pass);
  assert.ok(!waysToBuy(noCreative, l.target + 200).find((x) => x.id === 'bank').pass);
  assert.equal(analyzeDeal({ ...noCreative, price: 600000 }).value.call, 'pass');
  assert.equal(priceThatWorks({ ...duplex, rent: 300 }, 'bank'), 0);
  assert.equal(analyzeDeal({ ...duplex, rent: 300 }).value.call, 'pass');
});
test('never judges on the price alone, and says what is missing', () => {
  assert.equal(analyzeDeal(deal({ price: 200000 })).ok, false);
  assert.equal(analyzeDeal(deal({ rent: 2000 })).ok, false);
  assert.equal(analyzeDeal({ ...duplex, price: NaN }).ok, false);
  assert.equal(analyzeDeal({ ...duplex, years: 0 }).ok, false);
  const v = analyzeDeal({ ...duplex, taxes: 0, insurance: 0 }, { rentEstimated: true }).value;
  assert.ok(v.confirm.some((x) => /taxes are missing/.test(x)) && v.confirm.some((x) => /rent is an estimate/.test(x)));
});

import { readFileSync } from 'node:fs';
import { fillFromListing, isJustALink } from '../lib/toolbox/listing-fields.ts';
test('listing reader only fills what the listing says', () => {
  const x = fillFromListing({ is_listing: true, address: ' 9  Elm St ', asking_price: 249900, units: 2, monthly_rent_total: 2600, rent_is_estimate: true, property_tax_yearly: null, hoa_monthly: -5, insurance_yearly: 99999999, seller_signals: ['Price cut', 7, ''], year_built: 1965 });
  assert.deepEqual(x.fields, { price: '249900', units: '2', rent: '2600' });
  assert.equal(x.address, '9 Elm St'); assert.equal(x.rentEstimated, true); assert.deepEqual(x.signals, ['Price cut']);
  assert.ok(x.missing.includes('ARV') && x.missing.includes('repair costs') && x.missing.includes('property taxes'));
  assert.equal(fillFromListing({ monthly_rent_total: 2600, rent_is_estimate: null }).rentEstimated, true, 'unclear rent counts as an estimate');
  assert.equal(fillFromListing({ asking_price: 'DROP' }).fields.price, undefined);
  assert.ok(isJustALink('https://www.zillow.com/homedetails/123')); assert.ok(!isJustALink('https://x.co great house 3 bed'));
});
test('listing reader: account first, limit counted before the paid call, no link fetching', () => {
  const s = readFileSync('app/api/toolbox/read-listing/route.ts', 'utf8');
  const at = (x) => { const i = s.indexOf(x); assert.ok(i > 0, x); return i; };
  assert.ok(at('getRequestUser(request)') < at("insert({ user_id") && at("insert({ user_id") < at('await ask(MODEL)'));
  assert.equal((s.match(/fetch\(/g) || []).length, 1);
});
