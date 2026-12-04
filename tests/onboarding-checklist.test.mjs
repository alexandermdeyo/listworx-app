// Onboarding Step 1: setup checklist. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChecklist } from '../lib/onboarding-checklist.ts';

const today = new Date(2026, 11, 5);
const fullProfile = { company_name: 'Smith Painting', phone: '615-555-0100', bio: 'We paint.', logo_url: 'https://x/logo.png', partner_status: 'active' };
const docs = [
  { document_type: 'LICENSE', status: 'PENDING', expiration_date: '2027-06-01' },
  { document_type: 'INSURANCE', status: 'APPROVED', expiration_date: '2027-06-01' },
];
const done = { trades_confirmed_at: '2026-12-01', badge_confirmed_at: '2026-12-02' };
const base = { profile: fullProfile, tradesCount: 1, countiesCount: 2, documents: docs, onboarding: done, today };
const item = (c, id) => c.items.find((i) => i.id === id);

test('everything done: 100% and complete', () => {
  const c = buildChecklist(base);
  assert.equal(c.percent, 100);
  assert.equal(c.allComplete, true);
});

test('new contractor: lists missing profile fields', () => {
  const c = buildChecklist({ profile: { partner_status: 'applied' }, tradesCount: 0, countiesCount: 0, documents: [], onboarding: null, today });
  assert.deepEqual(item(c, 'profile-info').missing, ['Business name', 'Trades', 'Service area', 'Phone', 'About your business']);
  assert.equal(c.percent, 0);
  assert.equal(c.allComplete, false);
});

test('badge is locked (not counted) until approved', () => {
  const c = buildChecklist({ ...base, profile: { ...fullProfile, partner_status: 'under_review' }, onboarding: { trades_confirmed_at: 'x' } });
  assert.equal(item(c, 'badge').locked, true);
  assert.equal(c.percent, 100, 'everything they can do is done');
  assert.equal(c.allComplete, false, 'checklist stays until the badge is added');
});

test('approved contractor without badge confirmed is not complete', () => {
  const c = buildChecklist({ ...base, onboarding: { trades_confirmed_at: 'x' } });
  assert.equal(item(c, 'badge').complete, false);
  assert.equal(c.percent, 83);
});

test('rejected or expired documents do not count; legacy file link does', () => {
  const rejected = buildChecklist({ ...base, documents: [{ document_type: 'INSURANCE', status: 'REJECTED' }] });
  assert.equal(item(rejected, 'insurance').complete, false);
  const expired = buildChecklist({ ...base, documents: [{ document_type: 'INSURANCE', status: 'APPROVED', expiration_date: '2026-12-04' }] });
  assert.equal(item(expired, 'insurance').complete, false);
  const legacy = buildChecklist({ ...base, documents: [], profile: { ...fullProfile, insurance_document_url: 'https://x/coi.pdf' } });
  assert.equal(item(legacy, 'insurance').complete, true);
});

test('license marked not required counts as done', () => {
  const c = buildChecklist({ ...base, documents: [], profile: { ...fullProfile, license_status: 'not_required' } });
  assert.equal(item(c, 'license').complete, true);
});

test('every item links to a place on the dashboard', () => {
  for (const i of buildChecklist(base).items) assert.ok(i.target.tab && i.target.anchor, i.id);
});
