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

import { findIdleRequesters } from '../lib/unfinished-signups.ts';
test('idle requesters: homeowners, realtors and property managers with no request or listing', () => {
  const users = [u('h1', 'HOMEOWNER', 'h1@x.com', '2026-11-01T00:00:00Z'), u('h2', 'HOMEOWNER', 'h2@x.com'), u('r1', 'REALTOR', 'r1@x.com'), u('p1', 'PROPERTY_MANAGER', 'p1@x.com', '2026-12-04T00:00:00Z'), u('c1', 'CONTRACTOR', 'c1@x.com')];
  const out = findIdleRequesters(users, ['H2@x.com'], ['r1']);
  assert.deepEqual(out.map((x) => x.id), ['p1', 'h1']);
});
