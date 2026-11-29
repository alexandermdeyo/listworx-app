/**
 * The ListWorx Insider: welcome emails, one per role, sent once on signup.
 * Copy is word for word from "Newsletter Signup and Welcome Pack" section 2
 * (approved by Alexander 2026-11-29). Only two things are filled in here:
 * [First Name] (falls back to "there" when no name is given) and the
 * contractor's Scorecard [link] (https://listworx.co/scorecard).
 */

import type { NewsletterRole } from './newsletter-roles';

// Kept local (not imported) so this file has no runtime imports and can be unit tested directly.
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Each issue's call to action by role: contractors join, everyone else requests work. */
export const ROLE_CTA: Record<NewsletterRole, { label: string; url: string }> = {
  contractor: { label: 'Apply to join ListWorx', url: 'https://listworx.co/apply' },
  realtor: { label: 'Request a contractor', url: 'https://listworx.co/request' },
  homeowner: { label: 'Request a contractor', url: 'https://listworx.co/request' },
  property_manager: { label: 'Request a contractor', url: 'https://listworx.co/request' },
};

const SCORECARD_URL = 'https://listworx.co/scorecard';
const GUIDE_URL = 'https://listworx.co/blog/7-questions-before-hiring-a-contractor';

type Part = string | { link: string; text: string } | { cta: string; text: string };

const WELCOME: Record<NewsletterRole, { subject: string; paragraphs: Part[][] }> = {
  contractor: {
    subject: 'Welcome to the Insider. Here is your first tool.',
    paragraphs: [
      ['Thanks for joining The ListWorx Insider. Twice a month you will get one practical lesson on running a more profitable contracting business, tools you can use the same day, and a look at the contractors setting the standard here in Middle Tennessee.'],
      ['Your welcome gift: the free Contractor Scorecard. Answer a few honest questions about your business and get a score plus a clear path of what to fix first. It takes a few minutes and it does not cost anything.'],
      [{ cta: SCORECARD_URL, text: 'Take the Scorecard' }],
      [
        'And so you know where this comes from: ListWorx is a vetted contractor network built here in Gallatin. Joining is free, there are no per lead fees ever, and every homeowner or realtor request goes to a maximum of 3 vetted contractors, not 15. When you are ready, the door is open at ',
        { link: 'https://listworx.co/apply', text: 'listworx.co/apply' },
        '.',
      ],
    ],
  },
  realtor: {
    subject: 'Welcome to the Insider. A guide your clients will thank you for.',
    paragraphs: [
      ['Thanks for joining The ListWorx Insider. Twice a month you will get contractor insight you can use with clients, market practical guides, and first look at the vetted contractors joining the network in Middle Tennessee.'],
      ['Your welcome gift: our guide, 7 Questions to Ask Before Hiring a Contractor. Send it to any client getting pre listing work done. It makes you look good and it keeps them out of the deposit that disappeared stories.'],
      [{ cta: GUIDE_URL, text: 'Read the guide' }],
      [
        'When a client needs work done, you can send them to ',
        { link: 'https://listworx.co/request', text: 'listworx.co/request' },
        '. Every contractor in the network is checked for license, insurance, and time in business before they get a single referral, and each request goes to 3 contractors at most.',
      ],
    ],
  },
  homeowner: {
    subject: 'Welcome to the Insider. Start with the 7 questions.',
    paragraphs: [
      ['Thanks for joining The ListWorx Insider. Twice a month you will get plain spoken help on hiring the right contractor, what projects really cost, and how to keep your home in shape through the seasons.'],
      ['Your welcome gift: 7 Questions to Ask Before Hiring a Contractor. Five minutes with this list before you sign anything can save you months of trouble.'],
      [{ cta: GUIDE_URL, text: 'Read the guide' }],
      [
        'And when you are ready to start a project, ',
        { link: 'https://listworx.co/request', text: 'listworx.co/request' },
        ' connects you with up to 3 contractors who have already been checked for license, insurance, and time in business. No bidding war with 15 strangers. No lead site selling your number.',
      ],
    ],
  },
  property_manager: {
    subject: 'Welcome to the Insider. Vendors you can defend.',
    paragraphs: [
      ['Thanks for joining The ListWorx Insider. Twice a month you will get vendor standards you can hold people to, guides you can share with owners and tenants, and first look at vetted contractors joining the network across Middle Tennessee.'],
      ['Your welcome gift: 7 Questions to Ask Before Hiring a Contractor. It doubles as a vendor screening checklist, and it is the same standard we hold ListWorx contractors to.'],
      [{ cta: GUIDE_URL, text: 'Read the guide' }],
      [
        'When you need work done across your properties, ',
        { link: 'https://listworx.co/request', text: 'listworx.co/request' },
        ' sends it to a maximum of 3 contractors, each checked for license, insurance, and time in business first.',
      ],
    ],
  },
};

function partHtml(p: Part): string {
  if (typeof p === 'string') return escapeHtml(p);
  if ('cta' in p) return `<a class="cta" href="${p.cta}">${escapeHtml(p.text)}</a>`;
  return `<a href="${p.link}">${escapeHtml(p.text)}</a>`;
}

/** Subject, HTML body (inside the newsletter wrapper) and plain text for one role. */
export function welcomeEmail(role: NewsletterRole, firstName?: string | null) {
  const w = WELCOME[role];
  const name = String(firstName || '').trim().split(/\s+/)[0] || 'there';
  const bodyHtml = [
    `<p>Hi ${escapeHtml(name)},</p>`,
    ...w.paragraphs.map((parts) => `<p>${parts.map(partHtml).join('')}</p>`),
    `<p>Talk soon,<br/>Alex Deyo<br/>Founder, ListWorx</p>`,
  ].join('\n');
  const text = [
    `Hi ${name},`,
    ...w.paragraphs.map((parts) =>
      parts.map((p) => (typeof p === 'string' ? p : 'cta' in p ? `${p.text}: ${p.cta}` : p.text)).join(''),
    ),
    'Talk soon,\nAlex Deyo\nFounder, ListWorx',
  ].join('\n\n');
  return { subject: w.subject, bodyHtml, text };
}
