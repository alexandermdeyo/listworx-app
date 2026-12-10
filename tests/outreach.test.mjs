// Admin outreach. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderTemplate, unknownMergeFields, ineligibleReason, wasInvited, dailyLimit, startOfCentralDay, outreachFooterText, OUTREACH_POSTAL_ADDRESS } from '../lib/outreach.ts';

const opts = (o = {}) => ({ suppressed: new Set(), emailedBefore: new Set(), skipInvited: true, skipEmailedBefore: true, ...o });

test('merge fields fill in, with plain fallbacks and never "undefined"', () => {
  const c = { contact_person: 'Holly Smith', business_name: 'Sparkle Clean', trade: 'Home Cleaning', city: 'Gallatin' };
  assert.equal(renderTemplate('Hi {first_name} at {company}, {trade} in {city}', c), 'Hi Holly at Sparkle Clean, Home Cleaning in Gallatin');
  const out = renderTemplate('Hi {first_name}, {company} {trade} {city} {name}', {});
  assert.equal(out, 'Hi there, your business your trade your area there');
  assert.ok(!out.includes('undefined'));
  assert.equal(renderTemplate('Keep {unknown}', c), 'Keep {unknown}');
  assert.deepEqual(unknownMergeFields('{first_name} {county} {zip} {county}'), ['county', 'zip']);
});

test('never email: bad address, unsubscribed, members, applicants, not interested, do not contact', () => {
  assert.equal(ineligibleReason({ email: 'nope' }, opts()), 'no valid email');
  assert.equal(ineligibleReason({ email: 'A@B.com' }, opts({ suppressed: new Set(['a@b.com']) })), 'unsubscribed');
  for (const s of ['applied', 'member', 'not_interested', 'do_not_contact']) assert.ok(ineligibleReason({ email: 'a@b.com', handling_status: s }, opts()));
  assert.ok(ineligibleReason({ email: 'a@b.com', contractor_profile_id: 'x' }, opts()));
  assert.ok(ineligibleReason({ email: 'a@b.com', contractor_application_id: 'x' }, opts()));
  assert.equal(ineligibleReason({ email: 'a@b.com', handling_status: 'not_contacted' }, opts()), null);
});

test('already invited and earlier campaigns are skipped only when asked', () => {
  assert.equal(ineligibleReason({ email: 'a@b.com', already_invited: 'Yes 12/3' }, opts()), 'already invited');
  assert.equal(ineligibleReason({ email: 'a@b.com', already_invited: 'Yes' }, opts({ skipInvited: false })), null);
  assert.equal(ineligibleReason({ email: 'a@b.com' }, opts({ emailedBefore: new Set(['a@b.com']) })), 'emailed by an earlier campaign');
  assert.equal(ineligibleReason({ email: 'a@b.com' }, opts({ emailedBefore: new Set(['a@b.com']), skipEmailedBefore: false })), null);
  assert.equal(wasInvited('No'), false);
  assert.equal(wasInvited(''), false);
  assert.equal(wasInvited('emailed'), true);
});

test('daily limit defaults to 100', () => {
  assert.equal(dailyLimit(undefined), 100);
  assert.equal(dailyLimit('abc'), 100);
  assert.equal(dailyLimit('250'), 250);
});

test('Central day starts at local midnight in winter and summer', () => {
  assert.equal(new Date(startOfCentralDay(new Date('2026-12-10T20:00:00Z'))).toISOString(), '2026-12-10T06:00:00.000Z');
  assert.equal(new Date(startOfCentralDay(new Date('2026-07-04T20:00:00Z'))).toISOString(), '2026-07-04T05:00:00.000Z');
  assert.equal(new Date(startOfCentralDay(new Date('2026-12-11T03:00:00Z'))).toISOString(), '2026-12-10T06:00:00.000Z');
});

test('every outreach email carries the postal address and a working unsubscribe', () => {
  const t = outreachFooterText('https://listworx.co/api/outreach/unsubscribe?t=abc');
  assert.ok(t.includes(OUTREACH_POSTAL_ADDRESS) && t.includes('Unsubscribe: https://listworx.co/api/outreach/unsubscribe?t=abc'));
  const server = readFileSync('lib/server/outreach.ts', 'utf8');
  assert.ok(server.includes("'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'"));
  assert.ok(server.includes('footerExtra:'));
});

test('nothing is sent without approval: only approved (sending) campaigns go out, and each message is claimed once', () => {
  const server = readFileSync('lib/server/outreach.ts', 'utf8');
  assert.match(server, /if \(campaign\.status !== 'sending'\)/);
  assert.match(server, /update\(\{ status: 'sending' \}\)\.eq\('id', id\)\.eq\('status', 'queued'\)/);
  const route = readFileSync('app/api/admin/outreach/route.ts', 'utf8');
  assert.match(route, /Number\(b\.expected\) !== count/);
});

test('MIA can only save drafts: her tools never send or approve', () => {
  const tools = readFileSync('lib/server/admin-assistant-tools.ts', 'utf8');
  assert.ok(!/sendBatch|sendEmail|'approve'/.test(tools));
  assert.ok(tools.includes("createdBy: 'mia'"));
  const prompt = readFileSync('lib/assistant-prompt.ts', 'utf8');
  assert.match(prompt, /That only saves a draft/);
});

test('unsubscribe happens on POST; GET only shows a confirm page', () => {
  const src = readFileSync('app/api/outreach/unsubscribe/route.ts', 'utf8');
  const get = src.slice(src.indexOf('export async function GET'), src.indexOf('export async function POST'));
  assert.ok(!get.includes('suppress('));
  assert.ok(src.slice(src.indexOf('export async function POST')).includes('suppress('));
});
