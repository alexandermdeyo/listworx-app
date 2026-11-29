// The ListWorx Insider: signup page copy, role tagging and welcome emails. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { welcomeEmail, ROLE_CTA } from '../lib/newsletter-welcome.ts';
import { normalizeNewsletterRole } from '../lib/newsletter-roles.ts';

test('roles normalize; anything else is untagged', () => {
  assert.equal(normalizeNewsletterRole('property_manager'), 'property_manager');
  assert.equal(normalizeNewsletterRole('admin'), null);
  assert.equal(normalizeNewsletterRole(undefined), null);
});

test('each role gets its approved subject and gift', () => {
  const c = welcomeEmail('contractor', 'Holly');
  assert.equal(c.subject, 'Welcome to the Insider. Here is your first tool.');
  assert.match(c.text, /^Hi Holly,/);
  assert.match(c.text, /Take the Scorecard: https:\/\/listworx\.co\/scorecard/);
  assert.match(c.text, /the door is open at listworx\.co\/apply\./);
  assert.equal(welcomeEmail('realtor').subject, 'Welcome to the Insider. A guide your clients will thank you for.');
  assert.equal(welcomeEmail('homeowner').subject, 'Welcome to the Insider. Start with the 7 questions.');
  assert.equal(welcomeEmail('property_manager').subject, 'Welcome to the Insider. Vendors you can defend.');
  for (const r of ['realtor', 'homeowner', 'property_manager']) {
    assert.match(welcomeEmail(r).text, /https:\/\/listworx\.co\/blog\/7-questions-before-hiring-a-contractor/);
    assert.match(welcomeEmail(r).text, /listworx\.co\/request/);
  }
  assert.match(welcomeEmail('property_manager').text, /vendor screening checklist/);
});

test('no name falls back to "there"; names are escaped in HTML', () => {
  assert.match(welcomeEmail('homeowner', '').text, /^Hi there,/);
  assert.match(welcomeEmail('homeowner', '<b>x</b>').bodyHtml, /Hi &lt;b&gt;x&lt;\/b&gt;,/);
});

test('calls to action: contractors to /apply, everyone else to /request', () => {
  assert.equal(ROLE_CTA.contractor.url, 'https://listworx.co/apply');
  for (const r of ['realtor', 'homeowner', 'property_manager']) assert.equal(ROLE_CTA[r].url, 'https://listworx.co/request');
});

test('page and form use the approved copy; issue PDF is hosted unchanged', () => {
  const page = readFileSync('app/newsletter/page.tsx', 'utf8');
  const form = readFileSync('components/newsletter/InsiderSignupForm.tsx', 'utf8');
  assert.ok(page.includes('The ListWorx Insider'));
  assert.ok(page.includes('One email, twice a month. Real numbers, real standards, and the contractors and partners raising the bar in Middle Tennessee.'));
  assert.ok(form.includes('Send Me the Newsletter'));
  assert.ok(form.includes('Free forever. We never sell or share your email. One email per issue, about twice a month.'));
  assert.ok(form.includes('You are on the list.'));
  const pdf = readFileSync('public/newsletter/listworx-insider-issue-01-sample.pdf');
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
});

test('welcome email is sent once and role-targeted sends filter by role', () => {
  const sub = readFileSync('app/api/newsletter/subscribe/route.ts', 'utf8');
  assert.ok(sub.includes(".is('welcome_sent_at', null)"));
  const send = readFileSync('app/api/admin/newsletter/send/route.ts', 'utf8');
  assert.ok(send.includes("if (role) subQuery = subQuery.eq('role', role);"));
});
