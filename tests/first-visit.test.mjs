// Onboarding Step 3: first-visit explanation rules. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_VISIT_SECTIONS } from '../lib/first-visit.ts';

const sentences = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean).length;

test('every pop up is two sentences at most, with a help page', () => {
  for (const s of FIRST_VISIT_SECTIONS) {
    assert.ok(sentences(s.body) <= 2, `${s.key}: ${sentences(s.body)} sentences`);
    assert.ok(s.help.length >= 1, s.key);
  }
});

test('no pricing, no sales pressure, no dashes', () => {
  for (const s of FIRST_VISIT_SECTIONS) {
    const text = [s.title, s.body, ...s.help].join(' ');
    assert.doesNotMatch(text, /\$|pricing|upgrade|business pro|growth plan|buy now|don't miss|limited time|—|–/i, s.key);
  }
});

test('higher-tier and coming-later sections say so neutrally', () => {
  for (const key of ['social-posts', 'flyers', 'ai-toolkit']) {
    assert.match(FIRST_VISIT_SECTIONS.find((s) => s.key === key).body, /part of a higher membership level/, key);
  }
  for (const key of ['reviews', 'promo', 'notifications']) {
    assert.match(FIRST_VISIT_SECTIONS.find((s) => s.key === key).body, /coming later/, key);
  }
});

test('section keys are unique', () => {
  const keys = FIRST_VISIT_SECTIONS.map((s) => s.key);
  assert.equal(new Set(keys).size, keys.length);
});
