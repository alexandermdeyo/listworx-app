// Contractor application: saves as it is filled in, and only Submit when it is real. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanDraft, newestDraft } from '../lib/application-draft.ts';

const form = readFileSync('app/contractor-dashboard/ApplicationForm.tsx', 'utf8');

test('a draft keeps every answer on the form', () => {
  const types = readFileSync('app/contractor-dashboard/types.ts', 'utf8');
  const block = types.slice(types.indexOf('interface ApplicationFormState'), types.indexOf('export interface TierDisplay'));
  const input = {};
  for (const [, key, type] of block.matchAll(/^  (\w+): (.+);$/gm)) input[key] = type === 'boolean' ? true : type === 'string[]' ? ['a'] : 'x';
  assert.ok(Object.keys(input).length > 25);
  assert.deepEqual(cleanDraft({ form: input, step: 4 }).form, input);
});

test('a draft drops unknown fields, wrong types and bad steps', () => {
  const d = cleanDraft({ form: { first_name: 'Jo', partner_status: 'active', phone: 5, selectedTrades: ['a', 3] }, step: 99, savedAt: 'nope' }, '2027-01-02T00:00:00.000Z');
  assert.deepEqual(d, { form: { first_name: 'Jo', selectedTrades: ['a'] }, step: 6, savedAt: '2027-01-02T00:00:00.000Z' });
  assert.equal(cleanDraft(null), null);
  assert.equal(cleanDraft({ step: 2 }), null);
});

test('the newest copy wins', () => {
  const a = { form: {}, step: 1, savedAt: '2027-01-01T00:00:00Z' };
  const b = { form: {}, step: 3, savedAt: '2027-01-02T00:00:00Z' };
  assert.equal(newestDraft(a, b), b);
  assert.equal(newestDraft(a, null), a);
});

test('Google Reviews link is optional', () => {
  assert.ok(!form.includes('Please provide at least your Google Reviews link'));
  assert.ok(!/label="Google Reviews Link" required/.test(form));
});

test('"Application Submitted" needs a successful save, and paid plans continue to payment', () => {
  const check = form.indexOf('if (!applicationRes.ok) throw');
  assert.ok(check > 0 && check < form.indexOf('setSuccess(true)'));
  assert.ok(form.indexOf('onSuccess();') > check);
});

test('finish-application email is off unless the owner turns it on', () => {
  const send = readFileSync('lib/server/onboarding-email-send.ts', 'utf8');
  const fn = send.slice(send.indexOf('export async function sendFinishApplicationEmails'));
  assert.ok(fn.indexOf("!== 'true') return") < fn.indexOf('sendEmail('));
});

test('agreements are real checkboxes, so tapping the words works on a phone', () => {
  const step6 = form.slice(form.indexOf('{/* STEP 6'));
  assert.ok(step6.includes('type="checkbox"'));
  assert.ok(!/<div[^>]*onClick=\{\(\) => \{ set\(item\.field/.test(step6.replace(/\s+/g, ' ')));
});
