// Partner program: live dates, click links, dashboard order, edits, privacy. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isPartnerLive, safePartnerLink, isBotUserAgent, sortForContractor, summarizeClicks,
  normalizePlacement, cleanPartnerEdit, splitPartnerEdit,
} from '../lib/partners/rules.ts';

const now = new Date('2026-12-01T12:00:00Z');

test('a partner shows only while visible, with a logo, inside its dates', () => {
  const base = { is_visible: true, logo_url: 'https://x/logo.png' };
  assert.equal(isPartnerLive(base, now), true);
  assert.equal(isPartnerLive({ ...base, is_visible: false }, now), false);
  assert.equal(isPartnerLive({ ...base, logo_url: '' }, now), false);
  assert.equal(isPartnerLive({ ...base, starts_at: '2026-12-05T00:00:00Z' }, now), false);
  assert.equal(isPartnerLive({ ...base, ends_at: '2026-11-30T00:00:00Z' }, now), false);
  assert.equal(isPartnerLive({ ...base, starts_at: '2026-11-01T00:00:00Z', ends_at: '2026-12-31T00:00:00Z' }, now), true);
});

test('click links only go to real websites; bots are not counted', () => {
  assert.equal(safePartnerLink('example.com'), 'https://example.com/');
  assert.equal(safePartnerLink('javascript:alert(1)'), null);
  assert.equal(safePartnerLink(''), null);
  assert.equal(isBotUserAgent('Mozilla/5.0 (iPhone) Safari'), false);
  assert.equal(isBotUserAgent('Googlebot/2.1'), true);
  assert.equal(isBotUserAgent(''), true);
  assert.equal(normalizePlacement('dashboard'), 'dashboard');
  assert.equal(normalizePlacement('evil'), 'other');
});

test('dashboard order: featured, then the contractor’s trades, then admin order', () => {
  const list = [
    { name: 'C', display_order: 1, trades: [] },
    { name: 'B', display_order: 2, trades: ['Residential Cleaning'] },
    { name: 'A', display_order: 3, is_featured: true, trades: [] },
  ];
  const out = sortForContractor(list, ['residential cleaning']);
  assert.deepEqual(out.map((p) => p.name), ['A', 'B', 'C']);
  assert.equal(out[1].matchesTrade, true);
});

test('click report counts by month, by page, and contractor visits', () => {
  const s = summarizeClicks([
    { placement: 'home', clicked_at: '2026-11-10T15:00:00Z' },
    { placement: 'dashboard', clicked_at: '2026-11-20T15:00:00Z', contractor_id: 'c1' },
    { placement: 'dashboard', clicked_at: '2026-12-01T03:00:00Z', contractor_id: 'c2' }, // Nov 30 in Central time
  ]);
  assert.equal(s.total, 3);
  assert.equal(s.byMonth['2026-11'], 3);
  assert.equal(s.byPlacement.dashboard, 2);
  assert.equal(s.fromContractors, 2);
});

test('partner edits keep only allowed, changed, valid fields; codes and contacts stay private', () => {
  const c = cleanPartnerEdit(
    { description: ' New text ', link_url: 'javascript:x', is_featured: true, perk_code: 'LW10', contact_email: 'bad', logo_url: 'http://x' },
    { description: 'Old', perk_code: null },
  );
  // Invalid link, email and logo become empty, which matches the current (empty) values, so they drop out.
  assert.deepEqual(c, { description: 'New text', perk_code: 'LW10' });
  assert.equal(cleanPartnerEdit({ description: 'Same' }, { description: 'Same' }), null);
  const { pub, priv } = splitPartnerEdit({ description: 'x', perk_code: 'LW10', contact_email: 'a@b.co' });
  assert.deepEqual(Object.keys(pub), ['description']);
  assert.deepEqual(Object.keys(priv).sort(), ['contact_email', 'perk_code']);
});

test('public partner API never sends discount codes or contacts', () => {
  const src = readFileSync('app/api/promo-partners/route.ts', 'utf8');
  const pub = src.match(/const PUBLIC_COLUMNS =\s*'([^']+)'/)[1];
  for (const secret of ['perk_code', 'contact_email', 'contact_name']) assert.ok(!pub.includes(secret), secret);
  const dash = readFileSync('app/api/contractor/partners/route.ts', 'utf8');
  assert.ok(dash.includes("profile?.partner_status === 'active'") && dash.includes('if (active && live.length)'));
});

test('partner dashboard is protected and partner logins never take over other accounts', () => {
  const mw = readFileSync('middleware.ts', 'utf8');
  assert.ok(mw.includes("path.startsWith('/partner-dashboard') && role !== 'PARTNER' && role !== 'ADMIN'"));
  const invite = readFileSync('lib/server/partner-access.ts', 'utf8');
  assert.ok(invite.includes("if (existing.role !== 'PARTNER')"));
  const me = readFileSync('app/api/partner/me/route.ts', 'utf8');
  assert.ok(me.includes("if (!viewer.partnerIds.includes(partnerId) && !viewer.isAdmin)"));
});

test('partner pricing matches the approved brief and never mentions the private media trial', async () => {
  const { PARTNER_MENU, PARTNER_PACKAGE } = await import('../lib/partners/pricing.ts');
  assert.deepEqual(PARTNER_MENU.map((r) => r.price), ['$150', '$250', '$600/year', '$900/year', '$200 each', '$400', '$300']);
  assert.equal(PARTNER_PACKAGE.founding.price, '$2,500');
  assert.equal(PARTNER_PACKAGE.standard.price, '$3,600/year');
  assert.equal(PARTNER_PACKAGE.monthly.price, '$229/month');
  // Bought separately = 13 x $150 + $600 + $900 + 4 x $200 + $400 + $300.
  assert.equal(13 * 150 + 600 + 900 + 4 * 200 + 400 + 300, 4950);
  assert.equal(PARTNER_PACKAGE.boughtSeparately, 'about $4,950/year');
  for (const f of ['lib/partners/pricing.ts', 'components/partners/PartnerPricing.tsx', 'app/become-a-supplier-partner/page.tsx']) {
    assert.ok(!/trial/i.test(readFileSync(f, 'utf8').replace(/private media-partner trial/, '')), f);
  }
});

test('partner checkout: founding price for the first 10, server decides the annual price', async () => {
  const { annualPlanFor, PARTNER_PLANS } = await import('../lib/partners/pricing.ts');
  assert.equal(annualPlanFor(0), 'founding_annual');
  assert.equal(annualPlanFor(9), 'founding_annual');
  assert.equal(annualPlanFor(10), 'standard_annual');
  assert.equal(PARTNER_PLANS.founding_annual.amountCents, 250000);
  assert.equal(PARTNER_PLANS.standard_annual.amountCents, 360000);
  assert.equal(PARTNER_PLANS.monthly.amountCents, 22900);
  const api = readFileSync('app/api/partners/checkout/route.ts', 'utf8');
  assert.ok(api.includes("body.plan === 'monthly' ? 'monthly' : null"), 'browser can only choose monthly vs annual');
  const hook = readFileSync('lib/server/partner-webhook.ts', 'utf8');
  assert.ok(hook.includes(".eq('status', 'pending')") && hook.includes('is_visible: false'));
});
