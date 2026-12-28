// ListWorx Toolbox: tool list, access rules and calculator math. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOOLS, checkToolAccess, dashboardTools, menuTools, tierHasPaidTools, tierHasDocLogo, getTool } from '../lib/toolbox/registry.ts';
import { hasPaidResources } from '../lib/membership/benefits.ts';
import {
  markupToMargin, marginToMarkup, priceForMargin, priceForMarkup, jobProfitability, laborRate, breakEven, estimate, splitCents, cleaningEstimate,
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
  assert.deepEqual(free, ['before-after-photos', 'break-even', 'deal-analyzer', 'final-walkthrough', 'fix-and-flip', 'hiring-a-contractor', 'home-maintenance', 'home-sale', 'home-sale-prep', 'investor-buy-box', 'ironclad-self-assessment', 'labor-rate', 'max-offer', 'new-homeowner', 'private-lender-form', 'rental-property', 'rental-property-walkthrough']);
  assert.deepEqual(paid, ['cleaning-checklist', 'cleaning-estimator', 'commercial-cleaning-checklist', 'hiring-helper-or-sub', 'job-profitability', 'jobsite-quality-control', 'markup-vs-margin', 'project-estimating']);
  assert.equal(new Set(TOOLS.map((t) => t.slug)).size, TOOLS.length, 'slugs are unique');
});

test('owner approved publishing every tool (Nov 28 2026); free ones are in the menu and sitemap', () => {
  assert.ok(TOOLS.every((t) => t.status === 'published'));
  assert.deepEqual(menuTools('calculators').map((t) => t.slug), ['labor-rate', 'break-even']);
  assert.deepEqual(menuTools('checklists').map((t) => t.slug).sort(), ['before-after-photos', 'final-walkthrough', 'ironclad-self-assessment']);
  const sitemap = readFileSync(new URL('../app/sitemap.xml/route.ts', import.meta.url), 'utf8');
  const nav = readFileSync(new URL('../components/brand/BrandNavBar.tsx', import.meta.url), 'utf8');
  for (const t of TOOLS.filter((x) => x.access === 'free')) {
    assert.ok(sitemap.includes(`'/tools/${t.slug}'`), `${t.slug} in sitemap`);
    assert.ok(nav.includes(`href: '/tools/${t.slug}'`), `${t.slug} in the menu`);
  }
  for (const t of TOOLS.filter((x) => x.access === 'paid')) assert.ok(!sitemap.includes(`'/tools/${t.slug}'`), `${t.slug} (members only) stays out of the sitemap`);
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
  const draftPaid = { ...getTool('job-profitability'), status: 'draft' };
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
  assert.ok(!admin.some((t) => ['rental-property', 'home-sale-prep'].includes(t.slug)), 'client tools stay out of the contractor dashboard');
  assert.equal(admin.length, 13);
  assert.ok(admin.every((t) => !t.locked));
  const network = dashboardTools({ tier: 'network' });
  assert.equal(network.length, 13);
  assert.deepEqual(network.filter((t) => !t.locked).map((t) => t.slug).sort(), ['before-after-photos', 'break-even', 'final-walkthrough', 'ironclad-self-assessment', 'labor-rate'], 'Network gets the free tools only');
  assert.ok(dashboardTools({ tier: 'growth' }).every((t) => !t.locked), 'Growth unlocks everything');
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

const JOB = {
  mode: 'price', materials: 3000, laborWages: 2000, payrollBurdenPct: 20, subcontractors: 1000, equipment: 200,
  travelFuel: 150, permits: 100, disposal: 50, otherDirect: 100, contingencyPct: 5,
  overheadMode: 'amount', overhead: 1500, targetMarginPct: 20, price: 0, laborHours: 0,
};

test('job profitability, "what should I charge" (overhead in dollars), worked by hand', () => {
  const r = val(jobProfitability(JOB));
  close(r.payrollBurden, 400, 'burden = 20% of $2,000 wages');
  close(r.laborCost, 2400, 'labor with burden');
  close(r.directCosts, 7000, 'direct costs');
  close(r.contingency, 350, 'contingency 5%');
  close(r.jobCost, 7350, 'job cost');
  close(r.recommendedPrice, 11062.5, '(7,350 + 1,500) / 0.80');
  close(r.price, 11062.5, 'price mode prices at the recommendation');
  close(r.overhead, 1500, 'overhead');
  close(r.grossProfit, 3712.5, 'gross profit');
  close(r.operatingProfit, 2212.5, 'operating profit');
  close(r.operatingMarginPct, 20, 'operating margin hits target');
  close(r.totalBusinessCost, 8850, 'job cost + overhead');
  close(r.breakEvenPrice, 8850, 'break-even = job cost + overhead');
  assert.ok(Math.abs(r.markupPct - 50.5102) < 1e-3, 'markup on job cost');
  assert.equal(r.losesMoney, false);
  assert.equal(r.belowTarget, false);
  assert.equal(r.shortOfTarget, 0);
  assert.equal(r.profitPerLaborHour, null);
  assert.deepEqual(r.marginTable.map((m) => m.marginPct), [10, 15, 20, 25, 30, 35, 40]);
  close(r.marginTable.find((m) => m.marginPct === 20).price, 11062.5, 'table matches');
  // gross profit = operating profit + overhead: overhead is counted once
  close(r.grossProfit, r.operatingProfit + r.overhead, 'no double count');
});

test('job profitability, "what will I make" (overhead as % of price), worked by hand', () => {
  const r = val(jobProfitability({ ...JOB, mode: 'profit', overheadMode: 'percent', overhead: 15, price: 10000, laborHours: 40 }));
  close(r.overhead, 1500, '15% of $10,000');
  close(r.grossProfit, 2650, 'gross');
  close(r.operatingProfit, 1150, 'operating');
  close(r.operatingMarginPct, 11.5, 'operating margin');
  close(r.recommendedPrice, 11307.69, '7,350 / (1 - 0.15 - 0.20)');
  close(r.shortOfTarget, 1307.69, 'how much more to charge');
  close(r.breakEvenPrice, 8647.06, '7,350 / 0.85');
  close(r.profitPerLaborHour, 28.75, '1,150 / 40 hrs');
  assert.equal(r.belowTarget, true);
  assert.equal(r.losesMoney, false);
  const loss = val(jobProfitability({ ...JOB, mode: 'profit', overheadMode: 'percent', overhead: 15, price: 8000 }));
  close(loss.operatingProfit, -550, '8,000 - 7,350 - 1,200');
  assert.equal(loss.losesMoney, true);
  assert.ok(loss.grossProfit > 0, 'gross profit can be positive while the job loses money after overhead');
});

test('job profitability rejects bad input instead of showing wrong numbers', () => {
  const err = (o) => {
    const r = jobProfitability({ ...JOB, ...o });
    assert.equal(r.ok, false, JSON.stringify(o));
    return r.error;
  };
  err({ targetMarginPct: 100 });
  err({ overheadMode: 'percent', overhead: 100 });
  err({ overheadMode: 'percent', overhead: 85, targetMarginPct: 20 });
  err({ materials: -5 });
  err({ laborWages: NaN });
  err({ mode: 'profit', price: 0 });
  err({ materials: 0, laborWages: 0, subcontractors: 0, equipment: 0, travelFuel: 0, permits: 0, disposal: 0, otherDirect: 0 });
  // percent overhead: the table leaves out margins that would need 100% or more of the price
  const r = val(jobProfitability({ ...JOB, overheadMode: 'percent', overhead: 55, targetMarginPct: 20 }));
  assert.deepEqual(r.marginTable.map((m) => m.marginPct), [10, 15, 20, 25, 30, 35, 40]);
  const r2 = val(jobProfitability({ ...JOB, overheadMode: 'percent', overhead: 62, targetMarginPct: 20 }));
  assert.deepEqual(r2.marginTable.map((m) => m.marginPct), [10, 15, 20, 25, 30, 35]);
  // zero margin and zero overhead: price = job cost
  const z = val(jobProfitability({ ...JOB, overhead: 0, targetMarginPct: 0 }));
  close(z.price, 7350, 'price = job cost');
  close(z.operatingProfit, 0, 'no profit');
  assert.equal(z.losesMoney, false);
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
  const helper = readFileSync(new URL('../lib/server/toolbox-page.ts', import.meta.url), 'utf8');
  assert.match(helper, /logoOnPdfs: tierHasDocLogo\(tier\)/, 'logo flag comes from the verified tier');
  for (const p of ['project-estimating', 'job-profitability', 'markup-vs-margin', 'break-even', 'cleaning-estimator', '[slug]']) {
    const page = readFileSync(new URL(`../app/tools/${p}/page.tsx`, import.meta.url), 'utf8');
    assert.match(page, /requireToolPage\(/, `${p} checks access on the server`);
    assert.match(page, /viewer\.logoOnPdfs/, `${p} only shows a logo for Business Pro`);
  }
});

test('cleaning estimator, worked by hand (biweekly, deep clean, crew of 2)', () => {
  const base = { frequency: 'biweekly', hoursMode: 'rate', squareFeet: 2000, sqftPerHour: 500, laborHours: 0, extraTimePct: 50, crewSize: 2, laborCostPerHour: 20, suppliesPerVisit: 10, travelPerVisit: 15, overheadPct: 10, targetMarginPct: 20 };
  const r = val(cleaningEstimate(base));
  close(r.laborHours, 6, '2,000 / 500 = 4 hrs, +50% = 6');
  close(r.onSiteHours, 3, 'crew of 2');
  close(r.laborCost, 120, '6 x $20');
  close(r.visitCost, 145, '+ supplies + travel');
  close(r.pricePerVisit, 207.14, '145 / 0.70');
  close(r.overhead, 20.71, '10% of price');
  close(r.profitPerVisit, 41.43, 'price - cost - overhead');
  close(r.yearlyRevenue, 5385.64, '26 visits');
  close(r.monthlyRevenue, 448.8, '26 / 12 visits a month');
  assert.equal(r.visitsPerYear, 26);
  // hours mode: the cleaner's own estimate
  const h = val(cleaningEstimate({ ...base, hoursMode: 'hours', laborHours: 3, extraTimePct: 0, frequency: 'one-time' }));
  close(h.laborCost, 60, '3 x $20');
  assert.equal(h.visitsPerYear, 1);
  assert.equal(cleaningEstimate({ ...base, overheadPct: 50, targetMarginPct: 50 }).ok, false);
  assert.equal(cleaningEstimate({ ...base, sqftPerHour: 0 }).ok, false);
  assert.equal(cleaningEstimate({ ...base, laborCostPerHour: 0 }).ok, false);
  assert.equal(cleaningEstimate({ ...base, squareFeet: -1 }).ok, false);
});

test('every checklist tool has its content, and every checklist is a tool', async () => {
  const { CHECKLISTS } = await import('../lib/toolbox/checklists.ts');
  const checklistTools = TOOLS.filter((t) => t.kind === 'checklist').map((t) => t.slug).sort();
  assert.deepEqual(CHECKLISTS.map((c) => c.slug).sort(), checklistTools);
  for (const c of CHECKLISTS) {
    assert.ok(c.sections.length && c.sections.every((s) => s.items.length), c.slug);
    const text = JSON.stringify(c);
    assert.ok(!/\u2014|—/.test(text), `${c.slug}: no em dashes`);
  }
});

test('Toolbox screens only use opacity steps Tailwind 3.3 actually generates', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const root = new URL('..', import.meta.url).pathname;
  const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  const files = [...walk(join(root, 'app/tools')), ...walk(join(root, 'components/toolbox')), join(root, 'app/toolbox/page.tsx'), join(root, 'app/contractor-dashboard/ToolboxTab.tsx')].filter((f) => f.endsWith('.tsx'));
  const bad = /(?:text|bg|border|ring|decoration)-[a-zA-Z0-9-]+\/(15|35|45|55|65|85)(?![0-9])/;
  for (const f of files) assert.ok(!bad.test(readFileSync(f, 'utf8')), `${f} uses an opacity step that does not exist (e.g. /55)`);
});

/* ---------- investor and seller calculators (hand-worked) ---------- */

test('rental property: financed duplex worked by hand', async () => {
  const { rentalProperty, monthlyPayment } = await import('../lib/toolbox/property.ts');
  assert.ok(Math.abs(monthlyPayment(200000, 6, 30) - 1199.1) < 0.01);
  assert.equal(monthlyPayment(120000, 0, 10), 1000, 'zero interest');
  const base = { price: 250000, closing: 6000, repairs: 4000, downPct: 20, ratePct: 6, years: 30, rent: 2500, otherIncome: 0, vacancyPct: 8, taxes: 2400, insurance: 1200, hoa: 0, utilities: 100, maintenancePct: 5, replacePct: 5, managementPct: 10 };
  const v = rentalProperty(base).value;
  assert.equal(v.collected, 2300);
  assert.ok(Math.abs(v.expenses - 860) < 1e-9); // 200 + 100 + 100 + 460
  assert.ok(Math.abs(v.cashFlow - (1440 - 1199.1)) < 0.01);
  assert.equal(v.cashIn, 60000);
  assert.ok(Math.abs(v.capRate - 6.912) < 1e-9);
  assert.ok(Math.abs(v.grm - 8.3333) < 1e-3);
  assert.ok(Math.abs(v.dscr - 1.2009) < 1e-3);
  // At the break-even income, cash flow is zero.
  assert.ok(Math.abs(rentalProperty({ ...base, rent: v.breakEvenIncome }).value.cashFlow) < 0.01);
  assert.ok(Math.abs(rentalProperty({ ...base, mortgageInsurance: 100 }).value.cashFlow - (v.cashFlow - 100)) < 0.01);
  const cash = rentalProperty({ ...base, downPct: 100, ratePct: 0, years: 0 }).value;
  assert.equal(cash.payment, 0);
  assert.equal(cash.dscr, null);
  assert.equal(rentalProperty({ ...base, years: 0 }).ok, false);
  assert.equal(rentalProperty({ ...base, rent: NaN }).ok, false);
});

test('fix and flip and home sale worked by hand', async () => {
  const { fixAndFlip, sellerNet } = await import('../lib/toolbox/property.ts');
  const v = fixAndFlip({ arv: 300000, repairs: 40000, cushionPct: 10, buying: 4000, months: 5, monthly: 600, loanCosts: 9000, sellingPct: 8, profit: 35000, fee: 0, price: 190000 }).value;
  assert.equal(v.costs, 84000); // 44,000 + 4,000 + 3,000 + 9,000 + 24,000
  assert.equal(v.maxOffer, 181000);
  assert.equal(v.breakEvenPrice, 216000);
  assert.equal(v.profitAtPrice, 26000);
  assert.ok(Math.abs(v.returnAtPrice - 10.4) < 1e-9); // 26,000 / (190,000 + 60,000)
  const s = sellerNet({ price: 400000, payoff: 220000, otherLiens: 0, commissionPct: 5, closingPct: 1, repairs: 3000, credits: 5000, taxes: 1000, moving: 2000 }).value;
  assert.equal(s.net, 145000);
  assert.equal(sellerNet({ price: 0, payoff: 0, otherLiens: 0, commissionPct: 0, closingPct: 0, repairs: 0, credits: 0, taxes: 0, moving: 0 }).ok, false);
});

test('every long checklist prints on one sheet, front and back', async () => {
  const { CHECKLISTS } = await import('../lib/toolbox/checklists.ts');
  for (const c of CHECKLISTS.filter((x) => !x.scored)) {
    const items = c.sections.reduce((n, s) => n + s.items.length, 0);
    // Fill-in forms ask for written answers too, so those count.
    const enough = c.fields.length >= 14 ? items + c.fields.length >= 60 : items >= 70;
    assert.ok(enough, `${c.slug} is comprehensive (${items} items)`);
    assert.equal(new Set(c.sections.map((s) => s.title)).size, c.sections.length, `${c.slug}: section titles are unique`);
  }
  const prep = CHECKLISTS.find((c) => c.slug === 'home-sale-prep');
  assert.ok(prep.sections.filter((s) => s.title.startsWith('Clean')).length >= 4, 'cleaning is called out room by room');
});
