// ListWorx Toolbox: tool list, access rules and calculator math. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOOLS, checkToolAccess, dashboardTools, menuTools, tierHasPaidTools, tierHasDocLogo, getTool } from '../lib/toolbox/registry.ts';
import { hasPaidResources } from '../lib/membership/benefits.ts';
import {
  markupToMargin, marginToMarkup, priceForMargin, priceForMarkup, jobProfitability, laborRate, breakEven, estimate, splitCents,
} from '../lib/toolbox/calculators.ts';

const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} != ${b}`);
const val = (r) => {
  assert.equal(r.ok, true, r.error);
  return r.value;
};

/* ---------- registry and access ---------- */

test('owner decisions: which tools are free and which are paid', () => {
  const free = TOOLS.filter((t) => t.access === 'free').map((t) => t.slug).sort();
  const paid = TOOLS.filter((t) => t.access === 'paid').map((t) => t.slug).sort();
  assert.deepEqual(free, ['before-after-photos', 'break-even', 'final-walkthrough', 'hiring-a-contractor', 'ironclad-self-assessment', 'labor-rate']);
  assert.deepEqual(paid, ['hiring-helper-or-sub', 'job-profitability', 'jobsite-quality-control', 'markup-vs-margin', 'project-estimating']);
  assert.equal(new Set(TOOLS.map((t) => t.slug)).size, TOOLS.length, 'slugs are unique');
});

test('only tools the owner approved are published (Labor Rate, Nov 28 2026)', () => {
  const published = TOOLS.filter((t) => t.status === 'published').map((t) => t.slug);
  assert.deepEqual(published, ['labor-rate']);
  assert.deepEqual(menuTools('calculators').map((t) => t.slug), ['labor-rate']);
  assert.deepEqual(menuTools('checklists'), []);
});

test('Labor Rate is public: in the sitemap and the Business Tools menu', () => {
  assert.match(readFileSync(new URL('../app/sitemap.xml/route.ts', import.meta.url), 'utf8'), /'\/tools\/labor-rate'/);
  assert.match(readFileSync(new URL('../components/brand/BrandNavBar.tsx', import.meta.url), 'utf8'), /href: '\/tools\/labor-rate'/);
});

test('paid tool rule matches the membership rule', () => {
  for (const tier of [null, undefined, 'network', 'growth', 'business_pro', 'elite', '']) {
    assert.equal(tierHasPaidTools(tier), hasPaidResources(tier ?? null), String(tier));
  }
});

test('access: drafts are admin-only, free is open, paid needs Growth or Business Pro', () => {
  const draftPaid = getTool('job-profitability');
  assert.deepEqual(checkToolAccess(draftPaid, { signedIn: true, tier: 'business_pro' }), { ok: false, reason: 'not_found' });
  assert.deepEqual(checkToolAccess(draftPaid, { signedIn: true, tier: null, isAdmin: true }), { ok: true });
  assert.deepEqual(checkToolAccess(undefined, { signedIn: true, tier: 'growth' }), { ok: false, reason: 'not_found' });

  const paid = { ...draftPaid, status: 'published' };
  const free = { ...getTool('labor-rate'), status: 'published' };
  assert.deepEqual(checkToolAccess(free, { signedIn: false, tier: null }), { ok: true });
  assert.deepEqual(checkToolAccess(paid, { signedIn: false, tier: null }), { ok: false, reason: 'sign_in' });
  assert.deepEqual(checkToolAccess(paid, { signedIn: true, tier: 'network' }), { ok: false, reason: 'upgrade' });
  assert.deepEqual(checkToolAccess(paid, { signedIn: true, tier: 'growth' }), { ok: true });
  assert.deepEqual(checkToolAccess(paid, { signedIn: true, tier: 'business_pro' }), { ok: true });
});

test('dashboard: contractor tools only, paid ones locked for Network', () => {
  const admin = dashboardTools({ tier: null, isAdmin: true });
  assert.ok(!admin.some((t) => t.slug === 'hiring-a-contractor'), 'homeowner checklist is not in the contractor dashboard');
  assert.equal(admin.length, 10);
  assert.ok(admin.every((t) => !t.locked));
  assert.deepEqual(dashboardTools({ tier: 'network' }).map((t) => t.slug), ['labor-rate'], 'only published tools show');
});

/* ---------- calculators (hand-worked examples) ---------- */

test('markup and margin convert both ways', () => {
  close(val(markupToMargin(25)), 20, '25% markup = 20% margin');
  close(val(marginToMarkup(20)), 25, '20% margin = 25% markup');
  close(val(markupToMargin(100)), 50, '100% markup = 50% margin');
  close(val(priceForMargin(800, 20)), 1000, 'price for 20% margin on $800');
  close(val(priceForMarkup(800, 25)), 1000, 'price for 25% markup on $800');
  assert.equal(marginToMarkup(100).ok, false);
  assert.equal(markupToMargin(-5).ok, false);
});

test('job profitability: $10,000 job', () => {
  const r = val(jobProfitability({ price: 10000, materials: 3000, laborHours: 40, laborCostPerHour: 50, subcontractors: 1000, equipment: 200, otherCosts: 300, overheadPct: 10, targetMarginPct: 30 }));
  close(r.laborCost, 2000, 'labor');
  close(r.directCosts, 6500, 'direct');
  close(r.overhead, 1000, 'overhead');
  close(r.grossProfit, 3500, 'gross');
  close(r.grossMarginPct, 35, 'gross margin');
  close(r.netProfit, 2500, 'net');
  close(r.netMarginPct, 25, 'net margin');
  close(r.profitPerLaborHour, 62.5, 'per hour');
  assert.equal(r.belowTarget, true);
  assert.equal(val(jobProfitability({ price: 1000, materials: 0, laborHours: 0, laborCostPerHour: 0, subcontractors: 0, equipment: 0, otherCosts: 0, overheadPct: 0, targetMarginPct: 0 })).profitPerLaborHour, null);
  assert.equal(jobProfitability({ price: 0, materials: 0, laborHours: 0, laborCostPerHour: 0, subcontractors: 0, equipment: 0, otherCosts: 0, overheadPct: 0, targetMarginPct: 0 }).ok, false);
});

test('labor rate: $25/hr employee', () => {
  const r = val(laborRate({ hourlyWage: 25, paidHoursPerYear: 2080, payrollTaxPct: 10, workersCompPct: 5, benefitsPerYear: 6000, otherCostsPerYear: 1200, billablePct: 75, targetMarginPct: 30 }));
  close(r.annualWages, 52000, 'wages');
  close(r.totalAnnualCost, 67000, 'total cost');
  close(r.billableHours, 1560, 'billable hours');
  close(r.costPerBillableHour, 67000 / 1560, 'cost per billable hour');
  close(r.billRate, 67000 / 1560 / 0.7, 'bill rate');
  assert.equal(laborRate({ hourlyWage: 25, paidHoursPerYear: 2080, payrollTaxPct: 0, workersCompPct: 0, benefitsPerYear: 0, otherCostsPerYear: 0, billablePct: 0, targetMarginPct: 0 }).ok, false);
});

test('break-even rounds jobs up', () => {
  const r = val(breakEven({ fixedMonthly: 12000, averageJobPrice: 5000, averageMarginPct: 40 }));
  close(r.contributionPerJob, 2000, 'per job');
  assert.equal(r.jobsNeeded, 6);
  close(r.revenueNeeded, 30000, 'revenue');
  assert.equal(val(breakEven({ fixedMonthly: 12500, averageJobPrice: 5000, averageMarginPct: 40 })).jobsNeeded, 7);
  assert.equal(breakEven({ fixedMonthly: 1000, averageJobPrice: 5000, averageMarginPct: 0 }).ok, false);
});

test('estimate: contingency, markup and materials tax', () => {
  const r = val(estimate({
    lines: [
      { description: 'Paint and supplies', category: 'materials', quantity: 10, unitCost: 100 },
      { description: 'Painting labor', category: 'labor', quantity: 1, unitCost: 800 },
      { description: 'Permit', category: 'permits', quantity: 1, unitCost: 200 },
    ],
    contingencyPct: 10,
    markupPct: 25,
    materialsTaxPct: 7,
  }));
  close(r.costSubtotal, 2000, 'subtotal');
  close(r.contingency, 200, 'contingency');
  close(r.markup, 550, 'markup');
  close(r.materialsTax, 70, 'tax');
  close(r.price, 2820, 'price');
  close(r.marginPct, 20, 'margin');
  close(r.linePrices[0], 1375, 'materials line at selling price');
  assert.equal(Math.round(r.linePrices.reduce((a, b) => a + b, 0) * 100), Math.round((r.price - r.materialsTax) * 100), 'line prices add up to the cent');
});

test('estimate: printed amounts add up to the cent (bathroom sample)', () => {
  const lines = [
    ['materials', 1, 640], ['materials', 55, 6.5], ['materials', 1, 285],
    ['labor', 32, 48], ['subcontractor', 1, 450], ['disposal', 1, 175],
  ].map(([category, quantity, unitCost]) => ({ description: 'x', category, quantity, unitCost }));
  const res = estimate({ lines, contingencyPct: 5, markupPct: 30, materialsTaxPct: 9.75 });
  assert.ok(res.ok);
  const r = res.value;
  const c = (v) => Math.round(v * 100);
  assert.equal(c(r.linePrices.reduce((a, b) => a + b, 0)), c(r.price - r.materialsTax));
  assert.equal(c(r.costSubtotal) + c(r.contingency), c(r.costWithContingency));
  assert.equal(c(r.costWithContingency) + c(r.markup) + c(r.materialsTax), c(r.price));
  assert.equal(c(r.price), 482542);
  for (const p of r.linePrices) assert.ok(Math.abs(p * 100 - Math.round(p * 100)) < 1e-6, 'whole cents');
  const big = splitCents([0.005, 0.005, 0.005], 0.02);
  assert.equal(c(big.reduce((a, b) => a + b, 0)), 2);
  assert.equal(estimate({ lines: [], contingencyPct: 0, markupPct: 0, materialsTaxPct: 0 }).ok, false);
});

test('owner decision: only Business Pro gets their logo on PDFs', () => {
  assert.equal(tierHasDocLogo('business_pro'), true);
  for (const t of ['growth', 'network', null, undefined, '']) assert.equal(tierHasDocLogo(t), false, String(t));
  const page = readFileSync(new URL('../app/tools/project-estimating/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /member=\{tierHasDocLogo\(viewer\.tier\)\}/);
});
