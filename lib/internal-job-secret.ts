import { createHash, timingSafeEqual } from 'crypto';

/**
 * Shared secret for internal scheduled jobs, derived from the service role key
 * so no extra environment variable is needed. Both the Netlify scheduled
 * function and the API route compute the same value.
 */
export function internalJobSecret(job: string): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createHash('sha256').update(`listworx-internal-job:${job}:${key}`).digest('hex');
}

export function internalJobSecretMatches(job: string, provided: string | null): boolean {
  const expected = internalJobSecret(job);
  if (!expected || !provided) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}
