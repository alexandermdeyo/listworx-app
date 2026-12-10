// Video Tracker. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanPosts, defaultCaption, videoPath, isVideoStatus } from '../lib/video-tracker.ts';

test('post log keeps known platforms, one per platform, real links only', () => {
  const posts = cleanPosts([
    { platform: 'Facebook', posted_at: '2026-12-11', url: 'https://facebook.com/x' },
    { platform: 'Facebook', posted_at: '2026-12-12', url: 'javascript:alert(1)' },
    { platform: 'MySpace', posted_at: '2026-12-11' },
    { platform: 'Instagram', posted_at: 'bad' },
  ]);
  assert.equal(posts.length, 2);
  assert.deepEqual(posts[0], { platform: 'Facebook', posted_at: '2026-12-12', url: null });
  assert.match(posts[1].posted_at, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(cleanPosts('nope'), []);
});

test('caption falls back to hook plus close', () => {
  assert.equal(defaultCaption({ hook: 'Hook.', close_line: 'listworx.co/request.' }), 'Hook.\n\nlistworx.co/request.');
  assert.equal(defaultCaption({ caption: ' Mine ', hook: 'x' }), 'Mine');
});

test('video files are stored under the prompt id with a safe extension', () => {
  assert.equal(videoPath('abc', 'My Video.MOV', 5), 'abc/5.mov');
  assert.equal(videoPath('abc', 'weird.exe', 5), 'abc/5.mp4');
  assert.ok(isVideoStatus('posted') && !isVideoStatus('done'));
});

test('migration seeds the 12 December prompts once, into a private bucket', () => {
  const sql = readFileSync('supabase/migrations/20261210100000_video_tracker.sql', 'utf8');
  assert.equal((sql.match(/^\s+\(\d+, \d, '/gm) || []).length, 12);
  assert.match(sql, /where not exists \(select 1 from public\.video_prompts\)/);
  assert.match(sql, /'content-videos', 'content-videos', false/);
  assert.ok(!sql.includes('—'), 'no long dashes');
});

test('attach only accepts uploads under this prompt', () => {
  const route = readFileSync('app/api/admin/videos/route.ts', 'utf8');
  assert.match(route, /path\.startsWith\(`\$\{row\.id\}\/`\)/);
});
