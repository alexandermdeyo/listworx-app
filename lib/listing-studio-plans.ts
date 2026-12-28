/**
 * Listing Studio plans. The only source of prices and features: the public page,
 * the dashboard cards, checkout and the Stripe webhook all read this file.
 * Self-contained so it can be tested.
 *
 * Dec 27 2026: owner approved lower prices. Only features that work today are
 * listed. Flyers, landing pages, videos and team seats are in COMING_SOON until
 * they are built.
 */
export type StudioInterval = 'monthly' | 'annual';
export type StudioPlan = {
  id: 'starter_agent' | 'agent' | 'elite';
  name: string;
  monthlyPrice: number;
  /** Per month when billed once a year. */
  annualPrice: number;
  packages: number;
  highlight: boolean;
  bestFor: string;
  features: string[];
};

const PACKAGE = 'Each package: 3 Instagram captions, Facebook, LinkedIn, email, open house post and a rewritten description';
const plan = (id: StudioPlan['id'], name: string, monthlyPrice: number, annualPrice: number, packages: number, bestFor: string, highlight = false): StudioPlan => ({
  id, name, monthlyPrice, annualPrice, packages, bestFor, highlight,
  features: [`${packages} content packages a month`, PACKAGE, 'Written from your details and photos', 'Your name, brokerage and contact info built in'],
});

export const STUDIO_PLANS: StudioPlan[] = [
  plan('starter_agent', 'Starter Agent', 29, 24, 15, 'A few listings at a time'),
  plan('agent', 'Agent Pro', 79, 66, 50, 'Agents who always have listings', true),
  plan('elite', 'Elite', 149, 124, 150, 'High-volume agents and teams'),
];

export const COMING_SOON = ['PDF flyers', 'Listing landing pages', 'Slideshow videos', 'Team seats'];

export const getStudioPlan = (id: unknown) => STUDIO_PLANS.find((p) => p.id === id);
export const annualTotal = (p: StudioPlan) => p.annualPrice * 12;
export const savingsPct = (p: StudioPlan) => Math.round((1 - p.annualPrice / p.monthlyPrice) * 100);

/** Stripe line item. The amount always comes from this file, never from the browser. */
export function studioLineItem(p: StudioPlan, interval: StudioInterval) {
  return {
    quantity: 1,
    price_data: {
      currency: 'usd' as const,
      unit_amount: (interval === 'annual' ? annualTotal(p) : p.monthlyPrice) * 100,
      recurring: { interval: interval === 'annual' ? ('year' as const) : ('month' as const) },
      product_data: { name: `ListWorx Listing Studio: ${p.name}` },
    },
  };
}

/** Names the matching price saved in Stripe, such as ls_agent_monthly. */
export const studioLookupKey = (p: StudioPlan, interval: StudioInterval) => `ls_${p.id}_${interval}`;

type StripePrice = { id: string; unit_amount: number | null; currency: string; recurring?: { interval: string } | null };

/** Uses the price saved in Stripe when it matches this file; otherwise sends the amount directly, so nobody is charged a stale price. */
export function pickStudioLineItem(p: StudioPlan, interval: StudioInterval, saved?: StripePrice) {
  const line = studioLineItem(p, interval);
  const same = saved && saved.currency === 'usd' && saved.unit_amount === line.price_data.unit_amount && saved.recurring?.interval === line.price_data.recurring.interval;
  return same ? { quantity: 1, price: saved.id } : line;
}
