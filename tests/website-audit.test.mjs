// Website audit fixes (Jan 2027). Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEMBERSHIP_PLANS } from '../lib/membership/benefits.ts';
import { TESTIMONIALS, COMMUNITY_COUNTS } from '../lib/proof.ts';
import { COMPARISONS } from '../lib/compare.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('public copy never says a paid plan gets referral priority', () => {
  for (const f of ['app/faq/page.tsx', 'app/page.tsx', 'app/pricing/page.tsx', 'app/contractors/page.tsx']) {
    assert.doesNotMatch(read(f), /get priority among|priority matching/i, f);
  }
  assert.match(read('app/faq/page.tsx'), /never set by tier/);
});

test('homepage does not claim reviews or ratings that do not exist yet', () => {
  if (TESTIMONIALS.length === 0) assert.doesNotMatch(read('app/page.tsx'), /Rated by (real|verified) homeowners/);
});

test('every testimonial and count is complete before it can show', () => {
  for (const t of TESTIMONIALS) {
    for (const k of ['quote', 'name', 'company', 'county']) assert.ok(t[k], k);
    assert.match(t.permissionDate, /^\d{4}-\d{2}-\d{2}$/);
  }
  for (const c of COMMUNITY_COUNTS) assert.ok(c.count > 0 && c.asOf);
});

test('price cards carry an audience line and an anchor', () => {
  for (const p of MEMBERSHIP_PLANS) assert.ok(p.bestFor && p.anchor, p.id);
});

test('comparison pages are sourced and in the sitemap', () => {
  const sitemap = read('app/sitemap.xml/route.ts');
  for (const c of COMPARISONS) {
    assert.ok(c.sources.length > 0, c.slug);
    assert.ok(sitemap.includes(`'/vs/${c.slug}'`), c.slug);
  }
});

test('new public copy has no em dashes', () => {
  for (const f of ['lib/compare.ts', 'lib/progress.ts', 'public/llms.txt', 'app/flat-monthly-contractor-network/page.tsx']) assert.doesNotMatch(read(f), /\u2014/, f);
});

test('live count says cleaning services when that is all anyone covers', () => {
  const rule = new RegExp(read('lib/server/coverage.ts').match(/\/(\\bclean)\/i\.test/)[1], 'i');
  for (const n of ['Residential Cleaning', 'Property Clean-Out', 'Move-In / Move-Out Cleaning']) assert.match(n, rule);
  for (const n of ['Roofing', 'Moving Services']) assert.doesNotMatch(n, rule);
});
