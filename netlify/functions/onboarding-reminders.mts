import { createHash } from 'node:crypto';

// Daily: asks the site to send onboarding Email 2 (7-day setup reminder).
// Netlify runs scheduled functions only on the published production deploy.
export default async () => {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const site = process.env.URL;
  if (!key || !site) {
    console.error('[onboarding-reminders] missing SUPABASE_SERVICE_ROLE_KEY or URL');
    return new Response('not configured', { status: 503 });
  }
  const secret = createHash('sha256').update(`listworx-internal-job:onboarding-reminders:${key}`).digest('hex');
  const res = await fetch(`${site}/api/internal/onboarding-reminders`, { method: 'POST', headers: { 'x-job-secret': secret } });
  const body = await res.text();
  console.log(`[onboarding-reminders] ${res.status} ${body.slice(0, 500)}`);
  return new Response(body, { status: res.status });
};

export const config = { schedule: '0 15 * * *' };
