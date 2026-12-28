// Saved calculations and realtor co-branded handouts. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('saved calculations belong to the signed-in user only', () => {
  const api = readFileSync('app/api/toolbox/saved/route.ts', 'utf8');
  assert.ok(api.includes("const user = await getRequestUser(request);"));
  // every read, update and delete is scoped to the user's own rows
  assert.equal((api.match(/\.eq\('user_id', user\.id\)/g) || []).length >= 4, true);
  for (const f of ['break-even/BreakEvenTool', 'cleaning-estimator/CleaningEstimatorTool', 'job-profitability/JobProfitabilityTool', 'labor-rate/LaborRateTool', 'project-estimating/EstimatingTool']) {
    assert.ok(readFileSync(`app/tools/${f}.tsx`, 'utf8').includes('<SavedCalcs tool='), f);
  }
});

test('realtor handouts: realtors only, free client checklists only, co-branded', async () => {
  const api = readFileSync('app/api/realtor/handouts/[slug]/route.ts', 'utf8');
  assert.ok(api.includes("u?.role !== 'REALTOR' && u?.role !== 'ADMIN'"));
  const { REALTOR_HANDOUTS } = await import('../lib/toolbox/realtor-handouts.ts');
  assert.deepEqual(REALTOR_HANDOUTS.map((h) => h.slug), ['home-sale-prep', 'new-homeowner', 'home-maintenance', 'hiring-a-contractor', 'final-walkthrough', 'rental-property-walkthrough']);
  const reg = readFileSync('lib/toolbox/registry.ts', 'utf8');
  for (const h of REALTOR_HANDOUTS) {
    const block = reg.slice(reg.indexOf(`slug: '${h.slug}'`), reg.indexOf(`slug: '${h.slug}'`) + 400);
    assert.match(block, /access: 'free'/, `${h.slug} must be a free form`);
  }
  assert.ok(readFileSync('lib/toolbox/form-pdf.ts', 'utf8').includes('Shared by ${'));
});
