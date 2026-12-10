// Supplier partners by county. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { servesContractorArea } from '../lib/partners/rules.ts';

test('a partner with counties only shows to contractors in one of them', () => {
  assert.equal(servesContractorArea(['sumner', 'davidson'], ['sumner']), true);
  assert.equal(servesContractorArea(['sumner'], ['rutherford']), false);
});

test('no counties picked means everywhere; a contractor with no counties sees everyone', () => {
  assert.equal(servesContractorArea([], ['rutherford']), true);
  assert.equal(servesContractorArea(null, ['rutherford']), true);
  assert.equal(servesContractorArea(['sumner'], []), true);
});

test('the dashboard list applies the county filter', () => {
  const src = readFileSync('app/api/contractor/partners/route.ts', 'utf8');
  assert.match(src, /servesContractorArea\(p\.county_ids, countyIds\)/);
  assert.match(src, /from\('contractor_counties'\)/);
});
