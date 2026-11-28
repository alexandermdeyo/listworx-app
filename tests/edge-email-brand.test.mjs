// Supabase email functions: shared design and copy rules. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const FNS = ['send-contractor-email', 'send-realtor-email'];

test('both email functions use the same brand file', () => {
  assert.equal(read(`supabase/functions/${FNS[0]}/brand.ts`), read(`supabase/functions/${FNS[1]}/brand.ts`));
});

test('no street address, no em dashes, new navy and orange design', () => {
  for (const fn of FNS) {
    for (const file of ['index.ts', 'brand.ts']) {
      const src = read(`supabase/functions/${fn}/${file}`);
      assert.doesNotMatch(src, /Springdale|37066/, `${fn}/${file}`);
      assert.doesNotMatch(src, /—|&mdash;/, `${fn}/${file} has an em dash`);
      assert.doesNotMatch(src, /#E85000|LW_LOGO/, `${fn}/${file} uses the old design`);
    }
  }
  const brand = read('supabase/functions/send-contractor-email/brand.ts');
  assert.match(brand, /#0F2342/);
  assert.match(brand, /#F26A21/);
  assert.match(brand, /Gallatin, Tennessee/);
});

test('contractor emails match the current plans and never promise certification', () => {
  const src = read('supabase/functions/send-contractor-email/index.ts');
  assert.doesNotMatch(src, /'Basic'|Preferred|Elite|account manager|referrals per month|\$499|Certified Partner/);
  assert.match(src, /business_pro: \['Everything in Growth'/);
  assert.match(src, /never buys referral priority, approval or IronClad Certification/);
  assert.match(src, /It is not part of any plan/);
});

test('plan highlights in the email match the membership source of truth', () => {
  const src = read('supabase/functions/send-contractor-email/index.ts');
  const benefits = read('lib/membership/benefits.ts');
  for (const id of ['network', 'growth', 'business_pro']) {
    const email = src.match(new RegExp(`${id}: (\\[[^\\]]+\\])`))[1];
    const plan = benefits.slice(benefits.indexOf(`id: '${id}'`));
    const highlights = plan.match(/highlights: (\[[^\]]+\])/)[1];
    assert.equal(email, highlights, id);
  }
});

test('application email: documents are optional up front', () => {
  const src = read('supabase/functions/send-contractor-email/index.ts');
  const block = src.slice(src.indexOf("case 'application_received'"), src.indexOf("case 'application_approved'"));
  assert.match(block, /Licensing and insurance, where your trade requires them/);
  assert.match(block, /No uploads needed to apply/);
});

test('both functions stay server-only', () => {
  for (const fn of FNS) assert.match(read(`supabase/functions/${fn}/index.ts`), /if \(!isServiceRole\(req\)\) return json\(\{ error: 'Forbidden' \}, 403\)/, fn);
});
