// Proof-of-insurance: contractor picks which on-file documents to send. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shareableDocuments, defaultSelection, validSelection, shareLabel } from '../lib/document-share.ts';

const today = new Date(2026, 11, 5);
const docs = [
  { id: 'lic', document_type: 'LICENSE', status: 'APPROVED', expiration_date: '2027-01-01', storage_path: 'a/lic.pdf' },
  { id: 'other', document_type: 'OTHER', status: 'APPROVED', label: 'Workers comp certificate', storage_path: 'a/wc.pdf' },
  { id: 'ins', document_type: 'INSURANCE', status: 'PENDING', expiration_date: '2027-01-01', storage_path: 'a/coi.pdf' },
  { id: 'rej', document_type: 'INSURANCE', status: 'REJECTED', storage_path: 'a/old.pdf' },
  { id: 'exp', document_type: 'CERTIFICATION', status: 'APPROVED', expiration_date: '2026-12-04', storage_path: 'a/c.pdf' },
  { id: 'nofile', document_type: 'AWARD', status: 'APPROVED' },
];

test('only sendable documents, insurance first', () => {
  assert.deepEqual(shareableDocuments(docs, today).map((d) => d.id), ['ins', 'lic', 'other']);
});

test('insurance is pre-checked', () => {
  assert.deepEqual(defaultSelection(shareableDocuments(docs, today)), ['ins']);
});

test('selection is limited to the contractor\'s own sendable documents', () => {
  const list = shareableDocuments(docs, today);
  assert.deepEqual(validSelection(['lic', 'rej', 'someone-else', 'lic'], list), ['lic']);
  assert.deepEqual(validSelection('lic', list), []);
});

test('friendly labels', () => {
  assert.equal(shareLabel(docs[2]), 'Certificate of insurance');
  assert.equal(shareLabel(docs[1]), 'Workers comp certificate');
});

test('link is single-use and only the token hash is stored', () => {
  const route = readFileSync('app/api/send-documents/[token]/route.ts', 'utf8');
  assert.match(route, /\.is\('sent_at', null\)/, 'claims the link before sending');
  const lib = readFileSync('lib/server/document-share.ts', 'utf8');
  assert.match(lib, /token_hash: hashToken\(token\)/);
  assert.doesNotMatch(lib, /token:\s*token/);
});
