export type StandardTierId = 'basic' | 'preferred' | 'elite';
export type AddOnType = 'onetime' | 'monthly';

export type StandardTier = {
  id: StandardTierId;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  annualMonthly: number;
  stripeMonthlyEnvVar: string;
  stripeAnnualEnvVar: string;
  badge: string | null;
  territoryLock: boolean;
  rotationPriority: 'standard' | 'priority' | 'top';
  highlighted: boolean;
  description: string;
  included: string[];
  notIncluded: string[];
};

export type FounderTier = {
  id: 'basic_founder' | 'preferred_founder' | 'elite_founder';
  baseTierId: StandardTierId;
  name: string;
  firstYear: string;
  renewalRate: number;
  annualRenewalRate: number;
  standardRate: number;
  savingsMonthly: number;
  savingsAnnual: number;
  spotsPerCounty: number;
  stripeRenewalEnvVar: string;
  included: string[];
};

export type AddOn = {
  id:
    | 'ironclad_badge_kit'
    | 'decal_package_founder'
    | 'decal_package_standard'
    | 'google_business_optimization'
    | 'contractor_profile_video'
    | 'recruiting_templates'
    | 'profile_boost'
    | 'performance_report'
    | 'social_content_pack'
    | 'reputation_management'
    | 'ai_marketing_toolkit'
    | 'featured_spotlight'
    | 'flyer_builder';
  name: string;
  description: string;
  type: AddOnType;
  price: number;
  preferredPrice?: number;
  elitePrice?: number;
  includedIn?: StandardTierId[];
  partialIncludedIn?: StandardTierId[];
  partialNote?: string;
  quarterlyIncludedIn?: StandardTierId[];
  founderOnly?: boolean;
  founderPrice?: number | null;
  stripeEnvVar?: string;
  /** Not offered: hidden from every list and refused at checkout (e.g. no live Stripe price yet). */
  hidden?: boolean;
  stripeMonthlyEnvVar?: string;
  stripeAnnualEnvVar?: string;
  preferredStripeMonthlyEnvVar?: string;
  eliteStripeEnvVar?: string;
  eliteStripeMonthlyEnvVar?: string;
  highlight: boolean;
};

export const STANDARD_TIERS: StandardTier[] = [
  {
    id: 'basic',
    name: 'Network Member — Standard',
    monthlyPrice: 125,
    annualPrice: 1250,
    annualMonthly: 104,
    stripeMonthlyEnvVar: 'STRIPE_PRICE_BASIC_MONTHLY',
    stripeAnnualEnvVar: 'STRIPE_PRICE_BASIC_ANNUAL',
    badge: null,
    territoryLock: false,
    rotationPriority: 'standard',
    highlighted: false,
    description: 'Get into the network and start receiving referrals in your trade and county.',
    included: [
      'IronClad Verified badge and profile',
      'Matched with homeowners in your trade and county',
      'Verified reviews from real jobs',
      'No per-lead fees. Cancel anytime.',
    ],
    notIncluded: [
    ],
  },
  {
    id: 'preferred',
    name: 'Network Partner — Standard',
    monthlyPrice: 215,
    annualPrice: 2150,
    annualMonthly: 179,
    stripeMonthlyEnvVar: 'STRIPE_PRICE_PREFERRED_MONTHLY',
    stripeAnnualEnvVar: 'STRIPE_PRICE_PREFERRED_ANNUAL',
    badge: null,
    territoryLock: false,
    rotationPriority: 'priority',
    highlighted: true,
    description: 'Priority positioning plus the tools that make your profile worth clicking.',
    included: [
      'Everything in Member',
      "You're shown before Members in every match",
      "Text alert the moment you're matched",
      'IronClad badge kit for your truck, social, and print',
      'Ready-made posts and follow-up emails',
    ],
    notIncluded: [
    ],
  },
  {
    id: 'elite',
    name: 'Network Elite — Standard',
    monthlyPrice: 365,
    annualPrice: 3650,
    annualMonthly: 304,
    stripeMonthlyEnvVar: 'STRIPE_PRICE_ELITE_MONTHLY',
    stripeAnnualEnvVar: 'STRIPE_PRICE_ELITE_ANNUAL',
    badge: 'Elite',
    territoryLock: true,
    rotationPriority: 'top',
    highlighted: false,
    description: 'Own your territory. No other Elite contractor of your trade in your county.',
    included: [
      'Everything in Partner',
      'Top spot in every match',
      'Only 2 Elite per trade, per county',
      'Quarterly video shoot featuring your work',
      '2 social posts a month promoting your business',
    ],
    notIncluded: [],
  },
];

export const FOUNDER_TIERS: FounderTier[] = [
  {
    id: 'basic_founder',
    baseTierId: 'basic',
    name: 'Network Member — Founding',
    firstYear: 'Included',
    renewalRate: 100,
    annualRenewalRate: 1000,
    standardRate: 125,
    savingsMonthly: 25,
    savingsAnnual: 300,
    spotsPerCounty: 10,
    stripeRenewalEnvVar: 'NEXT_PUBLIC_STRIPE_PRICE_BASIC_FOUNDER_RENEWAL',
    included: [
      'IronClad Verified badge and profile',
      'Matched with homeowners in your trade and county',
      'Verified reviews from real jobs',
      'No per-lead fees. Cancel anytime.',
      'Founding Partner badge, permanent',
      'Price locked for life',
    ],
  },
  {
    id: 'preferred_founder',
    baseTierId: 'preferred',
    name: 'Network Partner — Founding',
    firstYear: 'Included',
    renewalRate: 175,
    annualRenewalRate: 1750,
    standardRate: 215,
    savingsMonthly: 40,
    savingsAnnual: 480,
    spotsPerCounty: 5,
    stripeRenewalEnvVar: 'NEXT_PUBLIC_STRIPE_PRICE_PREFERRED_FOUNDER_RENEWAL',
    included: [
      'Everything in Member',
      "You're shown before Members in every match",
      "Text alert the moment you're matched",
      'IronClad badge kit for your truck, social, and print',
      'Ready-made posts and follow-up emails',
      'Founding Partner badge, permanent',
      'Price locked for life',
    ],
  },
  {
    id: 'elite_founder',
    baseTierId: 'elite',
    name: 'Network Elite — Founding',
    firstYear: 'Included',
    renewalRate: 300,
    annualRenewalRate: 3000,
    standardRate: 365,
    savingsMonthly: 65,
    savingsAnnual: 780,
    spotsPerCounty: 2,
    stripeRenewalEnvVar: 'NEXT_PUBLIC_STRIPE_PRICE_ELITE_FOUNDER_RENEWAL',
    included: [
      'Everything in Partner',
      'Top spot in every match',
      'Only 2 Elite per trade, per county',
      'Quarterly video shoot featuring your work',
      '2 social posts a month promoting your business',
      'Founding Partner badge, permanent',
      'Price locked for life',
    ],
  },
];

const ALL_ADDONS: AddOn[] = [
  {
    id: 'ironclad_badge_kit',
    name: 'IronClad Digital Badge Kit',
    description: 'IronClad badge PNG files, email signature banner, Facebook cover template, and as-seen-on-ListWorx graphics. Use on your own social media and marketing.',
    type: 'onetime',
    price: 29,
    includedIn: ['preferred', 'elite'],
    founderPrice: null,
    stripeEnvVar: 'STRIPE_ADDON_IRONCLAD_BADGE_KIT_ONETIME',
    highlight: false,
  },
  {
    id: 'decal_package_founder',
    name: 'IronClad Decal Package: Founder',
    description: 'Vehicle decal, window cling, and yard sign with IronClad badge. Founder pricing.',
    type: 'onetime',
    price: 75,
    includedIn: [],
    founderOnly: true,
    stripeEnvVar: 'STRIPE_ADDON_DECAL_PACKAGE_FOUNDER',
    hidden: true, // owner 2026-11-19: founder offer retired (no founding enrollment in 2.0)
    highlight: false,
  },
  {
    id: 'decal_package_standard',
    name: 'IronClad Decal Package',
    description: 'Vehicle decal, window cling, and yard sign with IronClad badge.',
    type: 'onetime',
    price: 99,
    includedIn: [],
    founderOnly: false,
    stripeEnvVar: 'STRIPE_ADDON_DECAL_PACKAGE_STANDARD',
    highlight: false,
  },
  {
    id: 'google_business_optimization',
    name: 'Google Business Profile Optimization',
    description: 'We fully build out your Google Business Profile. Every field, photos, services, and a proper description. Most contractors pay $149 for this separately.',
    type: 'onetime',
    price: 149,
    includedIn: ['elite'],
    founderPrice: null,
    stripeEnvVar: 'STRIPE_ADDON_GOOGLE_BUSINESS_ONETIME',
    highlight: false,
  },
  {
    id: 'contractor_profile_video',
    hidden: true, // owner 2026-12-27: retired, video is now Kevin Craig's packages on Media Services
    name: 'Contractor Profile Video',
    description: '60-90 second professional video for your ListWorx profile and social media. Produced by the ListWorx team.',
    type: 'onetime',
    price: 299,
    elitePrice: 249,
    includedIn: [],
    stripeEnvVar: 'STRIPE_ADDON_PROFILE_VIDEO_ONETIME',
    eliteStripeEnvVar: 'STRIPE_ADDON_PROFILE_VIDEO_ELITE_ONETIME',
    highlight: true,
  },
  {
    id: 'recruiting_templates',
    hidden: true, // owner 2026-11-14: no live Stripe price yet
    name: 'Recruiting & Hiring Templates',
    description: 'Job posting templates, interview guides, and onboarding checklists for contractors ready to hire their first employee.',
    type: 'onetime',
    price: 49,
    includedIn: ['elite'],
    stripeEnvVar: 'STRIPE_ADDON_RECRUITING_TEMPLATES',
    highlight: false,
  },
  {
    id: 'profile_boost',
    name: 'Profile Boost',
    description: 'Your profile moves to the top of the referral rotation for your trade and county for the entire month.',
    type: 'monthly',
    price: 79,
    includedIn: ['elite'],
    quarterlyIncludedIn: ['preferred'],
    stripeMonthlyEnvVar: 'STRIPE_ADDON_PROFILE_BOOST_MONTHLY',
    highlight: true,
  },
  {
    id: 'performance_report',
    name: 'Monthly Performance Report',
    description: 'Branded PDF delivered every month showing your referral stats, response rate, IronClad score, and county ranking.',
    type: 'monthly',
    price: 29,
    includedIn: ['preferred', 'elite'],
    stripeMonthlyEnvVar: 'STRIPE_ADDON_PERFORMANCE_REPORT_MONTHLY',
    highlight: false,
  },
  {
    id: 'social_content_pack',
    name: 'Social Media Content Pack',
    description: 'Four branded, ready-to-post social media graphics per month. Your logo, your trade, your jobs.',
    type: 'monthly',
    price: 149,
    elitePrice: 119,
    partialIncludedIn: ['elite'],
    partialNote: '2 posts included with Elite, add more at $79/mo',
    stripeMonthlyEnvVar: 'STRIPE_ADDON_SOCIAL_CONTENT_MONTHLY',
    eliteStripeMonthlyEnvVar: 'STRIPE_ADDON_SOCIAL_CONTENT_ELITE_MONTHLY',
    highlight: true,
  },
  {
    id: 'reputation_management',
    name: 'Reputation Management',
    description: 'We monitor your Google reviews, respond to negative reviews on your behalf, and send follow-up templates to customers asking for reviews.',
    type: 'monthly',
    price: 149,
    elitePrice: 99,
    includedIn: [],
    stripeMonthlyEnvVar: 'STRIPE_ADDON_REPUTATION_MGMT_MONTHLY',
    eliteStripeMonthlyEnvVar: 'STRIPE_ADDON_REPUTATION_MGMT_ELITE_MONTHLY',
    highlight: false,
  },
  {
    id: 'ai_marketing_toolkit',
    name: 'AI Marketing Toolkit',
    description: 'Generate social posts, estimate follow-up emails, and job description templates using AI, built specifically for contractors.',
    type: 'monthly',
    price: 79,
    // Included at no charge with Network Partner and Network Elite; Network
    // Member can add it for $79/mo.
    includedIn: ['preferred', 'elite'],
    stripeMonthlyEnvVar: 'STRIPE_ADDON_AI_TOOLKIT_BASIC_MONTHLY',
    highlight: false,
  },
  {
    id: 'featured_spotlight',
    name: 'Featured Partner Spotlight',
    description: 'Monthly content marketing program. Contractor of the Week on the ListWorx homepage, featured section in the monthly newsletter, and at least one dedicated social post per month using your photos and project media.',
    type: 'monthly',
    price: 249,
    includedIn: [],
    stripeEnvVar: 'STRIPE_ADDON_FEATURED_SPOTLIGHT_MONTHLY',
    highlight: true,
  },
  {
    id: 'flyer_builder',
    name: 'Marketing Flyer Builder',
    description: 'Template-based marketing document creator. Choose templates, add your photos, change text, upload logo, download as PDF. ListWorx and IronClad badges included on every template.',
    type: 'monthly',
    price: 29,
    includedIn: ['preferred', 'elite'],
    stripeEnvVar: 'STRIPE_ADDON_FLYER_BUILDER_BASIC_MONTHLY',
    highlight: false,
  },
];

/** Add-ons contractors can see and buy. Hidden add-ons are excluded everywhere. */
export const ADDON_LIST: AddOn[] = ALL_ADDONS.filter((a) => !a.hidden);

export function getTierById(id: string) {
  return STANDARD_TIERS.find((t) => t.id === id) ?? null;
}

export function getTierByName(name?: string | null) {
  if (!name) return null;
  const normalized = name.trim().toLowerCase();
  return STANDARD_TIERS.find((t) => t.name.toLowerCase() === normalized || t.id === normalized) ?? null;
}

export function getFounderTierByBaseId(baseTierId: string) {
  return FOUNDER_TIERS.find((t) => t.baseTierId === baseTierId) ?? null;
}

export function getAddonById(id: string) {
  return ADDON_LIST.find((a) => a.id === id) ?? null;
}

export function getAddonsForTier(tierId: string) {
  return ADDON_LIST.filter((a) => !a.includedIn?.includes(tierId as StandardTierId));
}

export function getIncludedAddons(tierId: string) {
  return ADDON_LIST.filter((a) => a.includedIn?.includes(tierId as StandardTierId));
}

export function getAddonPriceForTier(addOn: AddOn, tierId?: string | null) {
  if (tierId === 'elite' && addOn.elitePrice) return addOn.elitePrice;
  if (tierId === 'preferred' && addOn.preferredPrice) return addOn.preferredPrice;
  return addOn.price;
}

export function getAddonEnvVarForTier(addOn: AddOn, tierId?: string | null, billingPeriod = 'monthly') {
  if (addOn.type === 'onetime') {
    if (tierId === 'elite' && addOn.eliteStripeEnvVar) return addOn.eliteStripeEnvVar;
    return addOn.stripeEnvVar ?? null;
  }

  if (billingPeriod === 'annual' && addOn.stripeAnnualEnvVar) return addOn.stripeAnnualEnvVar;
  if (tierId === 'elite' && addOn.eliteStripeMonthlyEnvVar) return addOn.eliteStripeMonthlyEnvVar;
  if (tierId === 'preferred' && addOn.preferredStripeMonthlyEnvVar) return addOn.preferredStripeMonthlyEnvVar;
  return addOn.stripeMonthlyEnvVar ?? null;
}

/**
 * Resolve a contractor's effective base tier from the `subscription_tier` /
 * `founder_tier` columns on `contractor_profiles`. Founder tiers map back to
 * their base ('preferred_founder' -> 'preferred'). Returns null when nothing
 * is set so callers can decide how to treat an unknown tier.
 */
export function resolveBaseTierId(
  profile: { subscription_tier?: string | null; founder_tier?: string | null } | null | undefined,
): StandardTierId | null {
  if (!profile) return null;
  const raw = String(profile.founder_tier || profile.subscription_tier || '').toLowerCase();
  if (!raw) return null;
  if (raw.includes('elite')) return 'elite';
  if (raw.includes('preferred') || raw.includes('partner')) return 'preferred';
  if (raw.includes('basic') || raw.includes('member')) return 'basic';
  return null;
}

/** Base tiers that include the AI Marketing Toolkit at no extra charge. */
export const AI_TOOLKIT_TIERS: StandardTierId[] = ['preferred', 'elite'];

/**
 * Shown alongside every tier's feature list. The network's benefits are still
 * expanding, and everything added lands in existing plans at no extra cost —
 * this frames that as upside, not fine print. Same copy for Founding and
 * Standard tiers. No specific partner/supplier names.
 */
export const TIER_GROWTH_NOTE =
  "Your membership keeps growing. We're adding direct supplier connections, training, and business tools you'll reach right from your dashboard. Each one included in your plan as it launches, at no extra cost. What you get today is the floor, not the ceiling.";

/**
 * Whether this contractor gets the AI Marketing Toolkit as part of their plan.
 * Fails open when the tier is unknown/unset so we never lock out a legitimate
 * contractor while tier data is still being backfilled.
 */
export function contractorHasAiToolkit(
  profile: Parameters<typeof resolveBaseTierId>[0],
): boolean {
  const tier = resolveBaseTierId(profile);
  if (tier == null) return true;
  return AI_TOOLKIT_TIERS.includes(tier);
}

/**
 * Add-ons whose purchase is temporarily switched off (owner decision
 * 2026-11-19): the price shown in the dashboard doesn't match Stripe, or there
 * is no working way to deliver what's sold. Prices and names are unchanged
 * here on purpose -- this only blocks buying until the offer is corrected.
 */
export const ADDON_PURCHASE_DISABLED: Record<string, string> = {
  ironclad_badge_kit: 'Dashboard shows $599; Stripe price is $29 (digital kit only)',
  featured_spotlight: 'Dashboard shows $299/mo or $2,990/yr; Stripe price is $249/mo (no annual price)',
  social_content_pack: 'Shows $149/mo ($119 Elite); Stripe prices are $299/mo and $179/mo',
  profile_boost: 'No Stripe product and no delivery process',
  performance_report: 'No Stripe product and no report generation',
  reputation_management: 'No Stripe product and no delivery process',
  ai_marketing_toolkit: 'No Stripe product; purchase does not unlock the AI Toolkit page',
  flyer_builder: 'A purchase never unlocks the Flyer Builder page (no purchase record is created)',
  territory_lock: 'No live Stripe price and no automated territory locking',
  decal_package_founder: 'Retired founding-member offer',
  contractor_profile_video: 'Retired Dec 27 2026: priced below what the media partner charges',
};

export function isAddonPurchaseDisabled(addonId: string | null | undefined): boolean {
  return Boolean(addonId && Object.prototype.hasOwnProperty.call(ADDON_PURCHASE_DISABLED, addonId));
}
