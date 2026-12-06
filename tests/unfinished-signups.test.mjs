// Admin: contractor logins with no application. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findUnfinishedSignups } from '../lib/unfinished-signups.ts';

const u = (id, role, email, created_at = '2026-12-01T00:00:00Z') => ({ id, role, name: id, email, phone: null, created_at });

test('lists contractor logins with no application and no profile, newest first', () => {
  const users = [
    u('a', 'CONTRACTOR', 'a@x.com', '2026-12-01T00:00:00Z'),
    u('b', 'CONTRACTOR', 'B@X.com'),
    u('c', 'CONTRACTOR', 'c@x.com'),
    u('d', 'HOMEOWNER', 'd@x.com'),
    u('e', 'ADMIN', 'e@x.com'),
    u('f', 'contractor', 'f@x.com', '2026-12-03T00:00:00Z'),
  ];
  const out = findUnfinishedSignups(users, ['b@x.com '], ['c']);
  assert.deepEqual(out.map((x) => x.id), ['f', 'a']);
});

import { readFileSync } from 'node:fs';
test('route filters role with an exact match (role is a database enum; ilike fails on enums)', () => {
  const src = readFileSync('app/api/admin/unfinished-signups/route.ts', 'utf8');
  assert.ok(!src.includes(".ilike('role'"));
  assert.ok(src.includes(".in('role', ['CONTRACTOR'])"));
});
