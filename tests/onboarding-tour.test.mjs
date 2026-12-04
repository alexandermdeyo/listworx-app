// Onboarding Step 2: guided walkthrough copy rules. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOUR_STOPS } from '../lib/onboarding-tour.ts';

const sentences = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean).length;

test('no more than 6 stops, in the agreed order', () => {
  assert.ok(TOUR_STOPS.length <= 6);
  assert.deepEqual(TOUR_STOPS.map((s) => s.id), ['profile-info', 'logo', 'documents', 'public-profile', 'referrals', 'content-tools']);
});

test('each stop is two or three plain sentences', () => {
  for (const s of TOUR_STOPS) {
    const n = sentences(s.body);
    assert.ok(n >= 2 && n <= 3, `${s.id} has ${n} sentences`);
  }
});

test('nothing about paid tiers, prices, or dashes', () => {
  for (const s of TOUR_STOPS) {
    const text = `${s.title} ${s.body}`;
    assert.doesNotMatch(text, /\$|price|pricing|upgrade|business pro|growth plan|premium|tier|subscription|membership|—|–/i, s.id);
  }
});

test('the referral stop states the 24 hour standard', () => {
  assert.match(TOUR_STOPS.find((s) => s.id === 'referrals').body, /24 hours/);
});
