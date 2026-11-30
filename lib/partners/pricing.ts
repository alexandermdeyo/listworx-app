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
  // Confirmed by Alexander 2026-11-29: the menu prices above add up to $4,950 for this package.
  boughtSeparately: 'about $4,950/year' as string | null,
  founding: { label: 'Founding Partner Package', price: '$2,500', per: '/year', terms: 'first 10 partners, rate locked for 12 months' },
  standard: { label: 'Standard package price after the founding group', price: '$3,600/year' },
  monthly: { label: 'Monthly option', price: '$229/month' },
  foundingNote:
    'The founding group is limited to 10 supplier partners. Founding partners lock their rate for 12 months and get first renewal rights on their placements.',
};

export const PARTNER_CTA = { label: 'Become a Partner', href: '/become-a-supplier-partner#inquire' };

/** Partner Package checkout plans (Stripe, inline prices; no catalog changes). */
export type PartnerPlan = 'founding_annual' | 'standard_annual' | 'monthly';
export const FOUNDING_LIMIT = 10;
export const PARTNER_PLANS: Record<PartnerPlan, { label: string; amountCents: number; interval: 'year' | 'month'; priceLabel: string }> = {
  founding_annual: { label: 'Founding Partner Package', amountCents: 250000, interval: 'year', priceLabel: '$2,500/year' },
  standard_annual: { label: 'Partner Package', amountCents: 360000, interval: 'year', priceLabel: '$3,600/year' },
  monthly: { label: 'Partner Package, monthly', amountCents: 22900, interval: 'month', priceLabel: '$229/month' },
};

/** Annual price offered right now: founding while fewer than 10 founding partners have paid. */
export const annualPlanFor = (paidFoundingCount: number): PartnerPlan =>
  paidFoundingCount < FOUNDING_LIMIT ? 'founding_annual' : 'standard_annual';

export const normalizePartnerPlan = (v: unknown): PartnerPlan | null =>
  v === 'founding_annual' || v === 'standard_annual' || v === 'monthly' ? v : null;
