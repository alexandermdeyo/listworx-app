// Onboarding Step 4: the three onboarding emails. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildChecklist, reminderLines } from '../lib/onboarding-checklist.ts';

const copy = readFileSync('lib/server/onboarding-emails.ts', 'utf8');

test('no email offers or implies emailing documents to ListWorx', () => {
  for (const banned of [/email (us|me) (your|the|a copy)/i, /send (us|me) (your|a copy|the)/i, /attach (your|a|the)/i, /reply with (your|a|the)/i, /forward (your|us|me)/i]) {
    assert.ok(!banned.test(copy), String(banned));
  }
  assert.ok(!/license|insurance|document/i.test(copy.replace(/\/\/.*$/gm, '')), 'emails do not ask for documents at all');
});

test('every email signs Alex Deyo, Founder and Owner, ListWorx', () => {
  assert.equal((copy.match(/signOff\(\)/g) || []).length, 4, 'defined once, used in all three html bodies');
  assert.equal((copy.match(/SIGN_OFF_TEXT/g) || []).length, 4, 'defined once, used in all three text bodies');
  assert.ok(copy.includes('Founder and Owner, ListWorx'));
});

test('copy rules: no em dashes, no Certified wording, referral mechanics stated', () => {
  assert.ok(!copy.includes('—') && !copy.includes('&mdash;'));
  assert.ok(!/IronClad Certified/i.test(copy));
  assert.ok(copy.includes('no more than 3 contractors'));
  assert.ok(copy.includes('within 24 hours'));
  assert.ok(copy.includes('Website Badge'));
});

test('welcome email does not list tasks', () => {
  const welcome = copy.slice(copy.indexOf('export function welcomeEmail'), copy.indexOf('export function setupReminderEmail'));
  assert.ok(!/<ul|<ol|emailChecklist/.test(welcome));
});

const base = { company_name: 'Doe Roofing', phone: '6155550100', bio: 'Roofs', logo_url: 'x', partner_status: 'applied', license_status: 'not_required' };

test('reminder lists only his own missing, unlocked items', () => {
  const c = buildChecklist({ profile: { ...base, phone: '', logo_url: '' }, tradesCount: 2, countiesCount: 1, documents: [{ document_type: 'insurance', status: 'approved' }], onboarding: { trades_confirmed_at: '2026-12-01' } });
  const lines = reminderLines(c);
  assert.deepEqual(lines, ['Complete your profile information (still needed: Phone)', 'Upload your logo']);
  assert.ok(!lines.some((l) => /badge/i.test(l)), 'locked badge item is never listed');
});

test('a finished profile gets no reminder lines', () => {
  const c = buildChecklist({ profile: base, tradesCount: 1, countiesCount: 1, documents: [{ document_type: 'insurance', status: 'approved' }], onboarding: { trades_confirmed_at: '2026-12-01' } });
  assert.deepEqual(reminderLines(c), []);
});

test('triggers are wired: welcome on application, verified on activation, reminder daily', () => {
  assert.ok(readFileSync('app/api/contractor-applications/route.ts', 'utf8').includes('sendWelcomeEmail('));
  const badge = readFileSync('lib/server/badge-kit-email.ts', 'utf8');
  assert.ok(badge.includes('verifiedEmail(') && badge.includes('verified_email_sent_at'));
  const send = readFileSync('lib/server/onboarding-email-send.ts', 'utf8');
  assert.ok(send.includes('reminder_email_sent_at') && send.includes('14 * DAY') && send.includes('7 * DAY'));
  assert.ok(readFileSync('netlify/functions/onboarding-reminders.mts', 'utf8').includes('schedule'));
});

test('admin onboarding view shows checklist, tour and each onboarding email with its date', () => {
  const route = readFileSync('app/api/admin/onboarding/route.ts', 'utf8');
  for (const f of ['tour_status', 'welcome_email_sent_at', 'reminder_email_sent_at', 'verified_email_sent_at', 'badge_kit_email_sent']) assert.ok(route.includes(f), f);
  const panel = readFileSync('components/admin/OnboardingPanel.tsx', 'utf8');
  for (const s of ['Setup checklist', 'Guided tour', 'Onboarding emails', 'Not seen yet', 'Not sent']) assert.ok(panel.includes(s), s);
  assert.ok(readFileSync('app/admin/crm/contractors/page.tsx', 'utf8').includes('<OnboardingPanel'));
});
