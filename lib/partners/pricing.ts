/**
 * Partner pricing, approved by Alexander on 2026-11-29 (final numbers).
 * Single source for the public Partners page and the contractor dashboard.
 * Signups go through the partner inquiry form until Stripe checkout for
 * partners is ready. Do not list the private media-partner trial anywhere.
 */

export const PARTNER_PRICING_HEADLINE = 'Partner With ListWorx';
export const PARTNER_PRICING_SUBHEAD =
  'Put your company in front of vetted Middle Tennessee contractors, realtors, homeowners, and property managers, every week of the year.';

export const PARTNER_MENU: Array<{ item: string; price: string }> = [
  { item: 'Newsletter ad spot, one issue (standard)', price: '$150' },
  { item: 'Newsletter ad spot, one issue (premium position)', price: '$250' },
  { item: 'Crawling logo bar on the ListWorx homepage, linked to your website', price: '$600/year' },
  { item: 'Placement in the contractor dashboard', price: '$900/year' },
  { item: 'Dedicated social media feature post', price: '$200 each' },
  { item: 'Newsletter featured partner spotlight article', price: '$400' },
  { item: 'Blog feature on listworx.co', price: '$300' },
];

export const PARTNER_PACKAGE = {
  name: 'The Partner Package',
  badge: 'Best Value',
  intro: 'Everything, one price:',
  includes: [
    'Ad in every other issue of The ListWorx Insider newsletter (13 issues a year)',
    'Crawling logo bar on the homepage, linked to your website',
    'Placement in the contractor dashboard',
    'Four dedicated social media features a year',
    'One newsletter spotlight article a year',
    'One blog feature a year',
  ],
  // "Bought separately: about $X/year" is held back until Alexander confirms the
  // figure: the menu prices above add up to $4,950 for this package, not $4,650.
  boughtSeparately: null as string | null,
  founding: { label: 'Founding Partner Package', price: '$2,500', per: '/year', terms: 'first 10 partners, rate locked for 12 months' },
  standard: { label: 'Standard package price after the founding group', price: '$3,600/year' },
  monthly: { label: 'Monthly option', price: '$229/month' },
  foundingNote:
    'The founding group is limited to 10 supplier partners. Founding partners lock their rate for 12 months and get first renewal rights on their placements.',
};

export const PARTNER_CTA = { label: 'Become a Partner', href: '/become-a-supplier-partner#inquire' };
