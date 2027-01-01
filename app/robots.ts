import type { MetadataRoute } from 'next';

// SITE_NOINDEX=true is set only on non-production sites (e.g. the
// listworx-security-test Netlify project) so search engines never index them.
// Production leaves it unset and keeps the normal rules below.
const NOINDEX = process.env.SITE_NOINDEX === 'true';

const PRIVATE_PATHS = ['/admin', '/api', '/aces-demo', '/go/', '/partner-dashboard'];

/**
 * Crawler policy (owner decision, Jan 1 2027, replaces the Nov 2026 rule):
 * every crawler may read the public pages, including the AI training crawlers
 * (GPTBot, ClaudeBot, Google-Extended) that were blocked before.
 * Only the private paths above stay off limits.
 */
export default function robots(): MetadataRoute.Robots {
  if (NOINDEX) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
    sitemap: 'https://listworx.co/sitemap.xml',
  };
}
