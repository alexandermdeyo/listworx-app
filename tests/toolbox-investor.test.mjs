import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maxOffer, meetsGoal, rentalProperty } from '../lib/toolbox/property.ts';

const near = (a, b, t = 0.01) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
const rent4 = { price: 450000, closing: 12100, repairs: 0, downPct: 20, ratePct: 8, years: 30, rent: 4800, otherIncome: 0, vacancyPct: 5, taxes: 6000, insurance: 2400, hoa: 0, utilities: 225, maintenancePct: 5, replacePct: 0, managementPct: 10, units: 4 };

test('rental: second loan, private note, credit, units and value from income', () => {
  const a = rentalProperty(rent4).value;
  const b = rentalProperty({ ...rent4, secondLoan: 45000, secondRatePct: 10, secondYears: 30, noteLoan: 10000, noteRatePct: 12, sellerCredit: 5000, marketCapPct: 10 }).value;
  near(b.payment - a.payment, 394.91 + 100);
  near(b.cashIn, a.cashIn - 60000);
  near(b.loanToPrice, (360000 + 55000) / 4500);
  near(a.perUnit * 4, a.cashFlow);
  near(b.worth, a.noiYear * 10);
  assert.equal(rentalProperty({ ...rent4, secondLoan: 1000 }).ok, false);
  assert.equal(rentalProperty({ ...rent4, units: 0.5 }).ok, false);
});

test('goals only come from the person', () => {
  assert.equal(meetsGoal(12, 0, 'at least'), null);
  assert.equal(meetsGoal(12, 10, 'at least'), true);
  assert.equal(meetsGoal(9, 10, 'at least'), false);
  assert.equal(meetsGoal(8.82, 8.82, 'at most'), true);
  assert.equal(meetsGoal(9, 8.82, 'at most'), false);
});

const ex = { arv: 475000, rulePct: 70, sqft: 1610, repairPerSqft: 34, repairTotal: 0, cushionPct: 10, months: 6, monthly: 933, buyPct: 2, sellPct: 8, borrowPct: 90, ratePct: 12, points: 2 };
test('max offer matches a worked example, at 70 through 85 percent, cash and borrowed', () => {
  const v = maxOffer(ex).value;
  near(v.main.offer, 266688); near(v.main.allIn, 337833.76); near(v.main.profitCash, 99166.24); near(v.main.profitLoan, 75226.24);
  assert.deepEqual(v.higher.map((h) => h.pct), [75, 80, 85]);
  [[290438, 74941.24, 49291.24], [314188, 50716.24, 23356.24], [337938, 26491.24, -2578.76]].forEach(([o, c, l], k) => { near(v.higher[k].offer, o); near(v.higher[k].profitCash, c); near(v.higher[k].profitLoan, l); });
  near(v.main.ownCash, 337833.76 + 23940 - 299250);
});
test('max offer: bids replace the per-foot estimate, and bad input is refused', () => {
  near(maxOffer({ ...ex, repairTotal: 60000 }).value.base, 60000);
  assert.deepEqual(maxOffer({ ...ex, rulePct: 90 }).value.higher.map((h) => h.pct), [95]);
  assert.ok(maxOffer({ ...ex, repairTotal: 900000 }).value.main.offer < 0);
  for (const b of [{ arv: 0 }, { rulePct: 0 }, { rulePct: 100 }, { sellPct: 100 }, { borrowPct: 101 }, { months: NaN }]) assert.equal(maxOffer({ ...ex, ...b }).ok, false);
});
