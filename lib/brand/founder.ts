/**
 * Founder photo and personal profile. Both stay hidden on the site until filled in.
 * 1. Drop a real photo in public/images/brand/ and set `photo`, e.g.
 *    { src: '/images/brand/alex-deyo.webp', alt: 'Alex Deyo, founder of ListWorx' }
 * 2. Paste the personal LinkedIn (or X) address into `profileUrl`.
 */
export const FOUNDER: {
  name: string;
  photo: { src: string; alt: string } | null;
  profileUrl: string | null;
  profileLabel: string;
} = {
  name: 'Alex Deyo',
  photo: null,
  profileUrl: null,
  profileLabel: 'Connect with Alex on LinkedIn',
};
