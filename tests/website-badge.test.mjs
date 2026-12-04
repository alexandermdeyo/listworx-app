// Contractor dashboard Website Badge snippet. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildWebsiteBadgeSnippet, canShowWebsiteBadge, WEBSITE_BADGE_IMAGE_URL } from '../lib/website-badge.ts';

test('badge shows only for approved (and active) contractors', () => {
  assert.equal(canShowWebsiteBadge('approved'), true);
  assert.equal(canShowWebsiteBadge('active'), true);
  for (const s of ['applied', 'under_review', 'paused', 'suspended', 'rejected', 'cancelled', 'removed', '', null, undefined]) {
    assert.equal(canShowWebsiteBadge(s), false, String(s));
  }
});

test('snippet links to that contractor profile, new tab, noopener, exact alt text', () => {
  const id = '3f2a9c1e-1111-4222-8333-444455556666';
  const html = buildWebsiteBadgeSnippet(id);
  assert.match(html, new RegExp(`<a href="https://listworx\\.co/contractors/${id}" target="_blank" rel="noopener">`));
  assert.match(html, /alt="ListWorx IronClad Verified Contractor"/);
  assert.ok(html.includes(`src="${WEBSITE_BADGE_IMAGE_URL}"`));
  assert.doesNotMatch(html, /href="https:\/\/listworx\.co\/?"/, 'never the homepage');
  assert.notEqual(buildWebsiteBadgeSnippet('other-id'), html, 'per contractor');
});

test('badge image is served from public/', () => {
  const path = new URL(WEBSITE_BADGE_IMAGE_URL).pathname;
  assert.ok(readFileSync(new URL(`../public${path}`, import.meta.url)).length > 0);
});

test('dashboard helper text is exact', () => {
  const src = readFileSync(new URL('../app/contractor-dashboard/WebsiteBadge.tsx', import.meta.url), 'utf8');
  assert.ok(src.includes('Add this badge to your website. It links to your ListWorx profile, where homeowners can see your verified status and send you a job request.'));
});
