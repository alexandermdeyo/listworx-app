// Public profile "Request proof of insurance". Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseProofOfInsuranceRequest, hasVerifiedInsurance, createRateLimiter } from '../lib/proof-of-insurance.ts';

const base = { contractorId: 'c1', name: 'Jane Smith', email: 'Jane@Example.com', phone: '', message: 'Kitchen remodel' };

test('valid request is cleaned', () => {
  const r = parseProofOfInsuranceRequest(base);
  assert.equal(r.ok, true);
  assert.equal(r.value.email, 'jane@example.com');
});

test('bad requests are rejected', () => {
  assert.equal(parseProofOfInsuranceRequest({ ...base, name: ' ' }).ok, false);
  assert.equal(parseProofOfInsuranceRequest({ ...base, email: 'nope' }).ok, false);
  assert.equal(parseProofOfInsuranceRequest({ ...base, contractorId: '' }).ok, false);
  assert.equal(parseProofOfInsuranceRequest({ ...base, message: 'cheap pills https://spam.test' }).ok, false);
});

test('header injection: newlines stripped from name', () => {
  const r = parseProofOfInsuranceRequest({ ...base, name: 'Jane\r\nBcc: x@y.z' });
  assert.equal(r.ok, true);
  assert.doesNotMatch(r.value.name, /[\r\n]/);
});

test('only approved, unexpired insurance qualifies', () => {
  const today = new Date(2026, 11, 4);
  assert.equal(hasVerifiedInsurance([{ document_type: 'INSURANCE', status: 'APPROVED', expiration_date: '2027-01-01' }], today), true);
  assert.equal(hasVerifiedInsurance([{ document_type: 'INSURANCE', status: 'APPROVED', expiration_date: '2026-12-04' }], today), true, 'valid through its expiration day');
  assert.equal(hasVerifiedInsurance([{ document_type: 'INSURANCE', status: 'APPROVED', expiration_date: '2026-12-03' }], today), false);
  assert.equal(hasVerifiedInsurance([{ document_type: 'INSURANCE', status: 'PENDING', expiration_date: '2027-01-01' }], today), false);
  assert.equal(hasVerifiedInsurance([{ document_type: 'LICENSE', status: 'APPROVED', expiration_date: '2027-01-01' }], today), false);
});

test('rate limiter caps per key', () => {
  const allow = createRateLimiter();
  for (let i = 0; i < 5; i++) assert.equal(allow('ip:1', 5, 1000, 0), true);
  assert.equal(allow('ip:1', 5, 1000, 0), false);
  assert.equal(allow('ip:2', 5, 1000, 0), true);
  assert.equal(allow('ip:1', 5, 1000, 2000), true, 'window resets');
});

test('profile never puts the contractor email in a proof-of-insurance link', () => {
  const page = readFileSync('app/contractors/[id]/page.tsx', 'utf8');
  assert.doesNotMatch(page, /getProofOfInsuranceHref|adeyo@listworx\.co/);
  const route = readFileSync('app/api/proof-of-insurance-request/route.ts', 'utf8');
  assert.match(route, /replyTo: req\.email/);
  assert.match(route, /to: profile\.email/);
});
