// Contractor Business Growth Scorecard: scoring rules. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREAS, MAX_POINTS, QUESTIONS, scoreAnswers } from '../lib/scorecard.ts';

const all = (idx) => Object.fromEntries(QUESTIONS.map((q) => [q.id, idx]));

test('every area has questions and every question belongs to an area', () => {
  for (const a of AREAS) assert.ok(QUESTIONS.some((q) => q.area === a.id), a.id);
  for (const q of QUESTIONS) assert.ok(AREAS.some((a) => a.id === q.area), q.id);
});

test('lowest and highest answers score 0% and 100%', () => {
  const low = scoreAnswers(all(0));
  const high = scoreAnswers(all(3));
  assert.equal(low.pct, 0);
  assert.equal(low.tier.id, 'foundation');
  assert.equal(high.pct, 100);
  assert.equal(high.points, MAX_POINTS);
  assert.equal(high.tier.id, 'established');
  assert.ok(low.complete && high.complete);
});

test('focus areas are the two weakest, lowest first', () => {
  const answers = all(3);
  answers.pricing = 0;
  answers.profit = 0;
  answers.follow_up = 1;
  const r = scoreAnswers(answers);
  assert.deepEqual(r.focus.map((f) => f.area.id), ['numbers', 'systems']);
});

test('bad or missing answers are ignored and mark the result incomplete', () => {
  const r = scoreAnswers({ reviews_count: 99, pricing: -1, profit: '2', nope: 1 });
  assert.equal(r.points, 0);
  assert.equal(r.complete, false);
});

test('API recomputes the score server-side and only signs up for the newsletter when ticked', () => {
  const src = readFileSync(new URL('../app/api/scorecard/route.ts', import.meta.url), 'utf8');
  assert.match(src, /scoreAnswers\(answers\)/);
  assert.match(src, /body\.newsletter === true/);
  assert.doesNotMatch(src, /body\.pct|body\.score/);
});

test('scorecard is public: canonical metadata, in the sitemap, linked from contractor pages', () => {
  const layout = readFileSync(new URL('../app/scorecard/layout.tsx', import.meta.url), 'utf8');
  assert.match(layout, /pageMetadata\(/);
  assert.match(layout, /path: '\/scorecard'/);
  assert.doesNotMatch(layout, /index:\s*false/);
  assert.match(readFileSync(new URL('../app/sitemap.xml/route.ts', import.meta.url), 'utf8'), /'\/scorecard'/);
  assert.match(readFileSync(new URL('../app/contractors/page.tsx', import.meta.url), 'utf8'), /href="\/scorecard"/);
  assert.match(readFileSync(new URL('../components/brand/BrandNavBar.tsx', import.meta.url), 'utf8'), /href: '\/scorecard'/);
});
