// Call tracker and contractor database. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { OUTCOMES, outcomeSubject, outcomeEmailText, callProgress, nextUp, parseCsv, csvRowsToContacts, telHref, handlingFromOutcome } from '../lib/call-tracker.ts';

test('five outcomes, in order', () => {
  assert.deepEqual(OUTCOMES.map((o) => o.label), ['Applied', 'Thinking about it', 'Call back', 'No answer', 'Not interested']);
});

test('outcome email: subject format and the note word for word', () => {
  assert.equal(outcomeSubject('POWCO', 'call_back'), 'Call outcome: POWCO — Call back');
  const note = 'Wants to talk after Tuesday.\nSaid: "send me the IronClad sheet" & his wife does the books.';
  const text = outcomeEmailText({ company: 'POWCO', outcome: 'call_back', callbackDate: '2026-12-09', note, loggedAt: 'x' });
  assert.ok(text.includes(note));
  assert.ok(text.includes('Call back on: 2026-12-09'));
});

test('progress and next up follow section then position order', () => {
  const items = [
    { id: 'd1', section: 'Document calls', position: 1, outcome: null },
    { id: 'f1', section: 'Founding calls', position: 1, outcome: 'applied' },
    { id: 'f2', section: 'Founding calls', position: 2, outcome: null },
  ];
  assert.deepEqual(callProgress(items), { done: 1, total: 3 });
  assert.equal(nextUp(items, ['Founding calls', 'Document calls']), 'f2');
});

test('tap to call and outcome to handling status', () => {
  assert.equal(telHref('(931) 561-1346'), 'tel:9315611346');
  assert.equal(handlingFromOutcome('applied'), 'applied');
  assert.equal(handlingFromOutcome('call_back'), 'interested');
  assert.equal(handlingFromOutcome('no_answer'), 'contacted');
});

test('CSV import keeps every value exactly, including quotes, commas and line breaks in Notes', () => {
  const csv = 'Business Name,Trade,Contact Person,Role,Email,Phone,Street Address,City,State,ZIP,Website,Instagram,Facebook,Already Invited,Source,Notes\n' +
    'A "Plus" Co,Plumbing,,Owner,,(615) 555-0101,"1 Main St, Ste 2",Gallatin,TN,37066,,,,No,web,"Verdict: good fit, ""licensed"".\nSecond line, kept."\n';
  const { contacts, missing } = csvRowsToContacts(parseCsv(csv));
  assert.deepEqual(missing, []);
  assert.equal(contacts.length, 1);
  assert.equal(contacts[0].street_address, '1 Main St, Ste 2');
  assert.equal(contacts[0].notes, 'Verdict: good fit, "licensed".\nSecond line, kept.');
  assert.equal(contacts[0].contact_person, null);
});

test('the real sheet parses to its full row count', { skip: !existsSync('/mnt/user-data/uploads/84bb30d8-ListWorx-Nashville-Contractor-Contacts.csv') }, () => {
  const { contacts } = csvRowsToContacts(parseCsv(readFileSync('/mnt/user-data/uploads/84bb30d8-ListWorx-Nashville-Contractor-Contacts.csv', 'utf8')));
  assert.equal(contacts.length, 1150);
});

test('admin only, and follow-up emails only send on an explicit send', () => {
  for (const f of ['app/api/admin/calls/route.ts', 'app/api/admin/contacts/route.ts', 'app/api/admin/contacts/[id]/route.ts', 'app/api/admin/calls/follow-up/route.ts']) {
    assert.ok(readFileSync(f, 'utf8').includes('requireAdminRequest(request)'), f);
  }
  const fu = readFileSync('app/api/admin/calls/follow-up/route.ts', 'utf8');
  assert.ok(fu.includes('if (!b.send) return'), 'preview unless send is true');
  assert.ok(fu.includes("from('contact_emails').insert"), 'every sent follow-up is logged');
});

test('a failed outcome email is recorded, not swallowed', () => {
  const s = readFileSync('lib/server/call-tracker.ts', 'utf8');
  assert.ok(s.includes("notify_status: 'failed'") && s.includes("notify_status: 'sent'"));
  assert.ok(readFileSync('app/admin/crm/calls/page.tsx', 'utf8').includes('did NOT send'));
});

test('call cards show the full research notes from the contractor sheet', () => {
  const route = readFileSync('app/api/admin/calls/route.ts', 'utf8');
  assert.ok(route.includes('contractor_contacts(email, notes, role, website, already_invited)'));
  const page = readFileSync('app/admin/crm/calls/page.tsx', 'utf8');
  assert.ok(page.includes('Research notes') && page.includes('Show all notes'));
  assert.ok(!/notes\.slice|substring\(/.test(page.slice(page.indexOf('function ResearchNotes'), page.indexOf('function FollowUp'))), 'notes are never cut short in the data');
});

import { extractRatings } from '../lib/call-tracker.ts';
test('rating line comes straight from the notes, with the source and "about" kept', () => {
  assert.deepEqual(extractRatings('Google 5.0 stars across about 158 reviews; BBB A+'), [{ rating: '5.0', count: 'about 158', source: 'Google' }]);
  assert.deepEqual(extractRatings('Rating 5.0 (8 reviews)'), [{ rating: '5.0', count: '8', source: null }]);
  assert.deepEqual(extractRatings('Google about 5.0 from 194 reviews, Angi 4.9 from 93 reviews, HomeAdvisor 4.8 from 98 reviews').map((r) => r.source), ['Google', 'Angi', 'HomeAdvisor']);
  assert.deepEqual(extractRatings('Owner is Chris. No reviews found.'), []);
});
