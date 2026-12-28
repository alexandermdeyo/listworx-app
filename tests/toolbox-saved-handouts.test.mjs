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

test('property calculators save to a free account, and the database allows the same tools', () => {
  const api = readFileSync('app/api/toolbox/saved/route.ts', 'utf8');
  const sql = readFileSync('supabase/migrations/20261228120000_save_property_calculators.sql', 'utf8');
  const allowed = api.match(/SAVABLE_TOOLS = \[([^\]]+)\]/)[1].match(/'[^']+'/g);
  for (const t of allowed) assert.ok(sql.includes(t), `${t} allowed by the database`);
  for (const t of ["'rental-property'", "'fix-and-flip'", "'home-sale'"]) assert.ok(allowed.includes(t));
  assert.ok(!/drop table|delete from|update /i.test(sql), 'no data changes');
  assert.ok(readFileSync('app/api/admin/property-tool-users/route.ts', 'utf8').includes('requireAdminRequest(request)'));
});

test('investor count: people not saves, admins left out, home sellers not counted', async () => {
  const { summarizePropertyUsers } = await import('../lib/toolbox/property-users.ts');
  const r = summarizePropertyUsers(
    [
      { user_id: 'a', tool: 'rental-property', updated_at: '2027-01-01' },
      { user_id: 'a', tool: 'fix-and-flip', updated_at: '2027-01-03' },
      { user_id: 'b', tool: 'home-sale', updated_at: '2027-01-02' },
      { user_id: 'me', tool: 'fix-and-flip', updated_at: '2027-01-04' },
    ],
    [{ id: 'a', name: 'A', email: 'a@x.co', role: 'HOMEOWNER' }, { id: 'me', name: 'Me', email: 'm@x.co', role: 'ADMIN' }],
  );
  assert.equal(r.investors, 1);
  assert.deepEqual(r.people.map((p) => p.id), ['a', 'b']);
  assert.equal(r.people[0].last, '2027-01-03');
});
