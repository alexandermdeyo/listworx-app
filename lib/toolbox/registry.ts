/**
 * ListWorx Toolbox: the list of every tool, who it is for, and who may open it.
 * Self-contained (no imports) so the access rules can be unit tested.
 *
 * Owner rules (Nov 28 2026):
 * - Free tools are full use, PDF included, with no sign-in.
 * - Paid tools need a verified Growth or Business Pro membership, checked on the server.
 * - Network (free) accounts get only the free tools.
 * - Nothing is shown to the public until Alex publishes it. Drafts are admin-only.
 * - Nov 28 2026: Alex approved publishing every tool on this list.
 * - Dec 27 2026: free homeowner, seller and investor tools added at Alex's request.
 */

export type ToolKind = 'calculator' | 'checklist';
export type ToolAudience = 'office' | 'field' | 'customer' | 'homeowner' | 'investor';
export type ToolAccess = 'free' | 'paid';
export type ToolStatus = 'draft' | 'approved' | 'published';
/** Where a free tool shows in the public Business Tools menu. */
export type ToolMenu = 'calculators' | 'checklists' | 'homeowner' | 'investor';

export type Tool = {
  slug: string;
  title: string;
  /** One line for cards and the Toolbox page. */
  summary: string;
  kind: ToolKind;
  audience: ToolAudience[];
  access: ToolAccess;
  /** Publish state. Starts as draft; only the owner moves a tool to published. */
  status: ToolStatus;
  menu?: ToolMenu;
  /** Realtors may download it with their own branding for clients. */
  realtorCobrand?: boolean;
  /** Made for one trade (shown first to contractors in that trade). Unset = every trade. */
  trade?: 'cleaning';
};

export const TOOLS: Tool[] = [
  {
    slug: 'job-profitability',
    title: 'Job Profitability Calculator',
    summary: 'Know what to charge, or see what a job really leaves you after every cost and your overhead.',
    kind: 'calculator',
    audience: ['office'],
    access: 'paid',
    status: 'published',
  },
  {
    slug: 'markup-vs-margin',
    title: 'Markup vs Margin Calculator',
    summary: 'Convert markup to margin and back, and find the price that hits your target margin.',
    kind: 'calculator',
    audience: ['office'],
    access: 'paid',
    status: 'published',
  },
  {
    slug: 'labor-rate',
    title: 'Labor Rate Calculator',
    summary: 'Find the true cost of an hour of labor and the rate you need to bill to cover it.',
    kind: 'calculator',
    audience: ['office'],
    access: 'free',
    status: 'published',
    menu: 'calculators',
  },
  {
    slug: 'project-estimating',
    title: 'Project Estimating Worksheet',
    summary: 'Build a line-item estimate with your markup and download it as a branded estimate.',
    kind: 'calculator',
    audience: ['office', 'customer'],
    access: 'paid',
    status: 'published',
  },
  {
    slug: 'break-even',
    title: 'Break-Even Calculator',
    summary: 'Find how many jobs and how much revenue you need each month to cover your fixed costs.',
    kind: 'calculator',
    audience: ['office'],
    access: 'free',
    status: 'published',
    menu: 'calculators',
  },
  {
    slug: 'hiring-helper-or-sub',
    title: 'Hiring a Helper or Sub Checklist',
    summary: 'What to check before you put a helper or subcontractor on a job.',
    kind: 'checklist',
    audience: ['office'],
    access: 'paid',
    status: 'published',
  },
  {
    slug: 'hiring-a-contractor',
    title: 'Hiring a Contractor Checklist',
    summary: 'What a homeowner should check before hiring a contractor.',
    kind: 'checklist',
    audience: ['homeowner'],
    access: 'free',
    status: 'published',
    menu: 'homeowner',
    realtorCobrand: true,
  },
  {
    slug: 'jobsite-quality-control',
    title: 'Jobsite Quality Control Checklist',
    summary: 'Phase-by-phase checks for workmanship, safety, cleanup and protecting the home.',
    kind: 'checklist',
    audience: ['field'],
    access: 'paid',
    status: 'published',
  },
  {
    slug: 'final-walkthrough',
    title: 'Final Walkthrough Checklist',
    summary: 'Walk the job with your customer, build the punch list and record sign-off.',
    kind: 'checklist',
    audience: ['field', 'customer'],
    access: 'free',
    status: 'published',
    menu: 'checklists',
  },
  {
    slug: 'before-after-photos',
    title: 'Before and After Photography Checklist',
    summary: 'The shot list for jobsite photos that help win the next job.',
    kind: 'checklist',
    audience: ['field'],
    access: 'free',
    status: 'published',
    menu: 'checklists',
  },
  {
    slug: 'ironclad-self-assessment',
    title: 'IronClad Standards Self-Assessment',
    summary: 'Score your business against each IronClad Standard and see where to improve.',
    kind: 'checklist',
    audience: ['office'],
    access: 'free',
    status: 'published',
    menu: 'checklists',
  },
  {
    slug: 'cleaning-estimator',
    title: 'Cleaning Job Estimator',
    summary: 'Price residential and commercial cleans, one-time or recurring, from your own rates and hours.',
    kind: 'calculator',
    audience: ['office'],
    access: 'paid',
    status: 'published',
    trade: 'cleaning',
  },
  {
    slug: 'cleaning-checklist',
    title: 'Room-by-Room Cleaning Checklist',
    summary: 'Standard, deep, move-in and move-out cleaning, room by room, with a final inspection.',
    kind: 'checklist',
    audience: ['field'],
    access: 'paid',
    status: 'published',
    trade: 'cleaning',
  },
  {
    slug: 'commercial-cleaning-checklist',
    title: 'Commercial Cleaning Checklist',
    summary: 'Offices, restrooms, break rooms and closing up, with an issue log for the client.',
    kind: 'checklist',
    audience: ['field'],
    access: 'paid',
    status: 'published',
    trade: 'cleaning',
  },
  {
    slug: 'home-sale-prep',
    title: 'Home Sale Prep Checklist',
    summary: 'Room by room, what to fix, clean and put away before photos and showings.',
    kind: 'checklist',
    audience: ['homeowner'],
    access: 'free',
    status: 'published',
    menu: 'homeowner',
    realtorCobrand: true,
  },
  {
    slug: 'home-sale',
    title: 'Home Sale Calculator',
    summary: 'Estimate what you walk away with after the mortgage, commissions and closing costs.',
    kind: 'calculator',
    audience: ['homeowner'],
    access: 'free',
    status: 'published',
    menu: 'homeowner',
  },
  {
    slug: 'new-homeowner',
    title: 'New Homeowner Checklist',
    summary: 'What to do before you move in, on day one and in your first month.',
    kind: 'checklist',
    audience: ['homeowner'],
    access: 'free',
    status: 'published',
    menu: 'homeowner',
    realtorCobrand: true,
  },
  {
    slug: 'home-maintenance',
    title: 'Seasonal Home Maintenance Checklist',
    summary: 'Small jobs through the year that help you avoid the big ones, with a log.',
    kind: 'checklist',
    audience: ['homeowner'],
    access: 'free',
    status: 'published',
    menu: 'homeowner',
    realtorCobrand: true,
  },
  {
    slug: 'rental-property',
    title: 'Rental Property Calculator',
    summary: 'Monthly cash flow, cap rate, cash-on-cash, GRM and debt coverage for any rental.',
    kind: 'calculator',
    audience: ['investor'],
    access: 'free',
    status: 'published',
    menu: 'investor',
  },
  {
    slug: 'deal-analyzer',
    title: 'Deal Analyzer',
    summary: 'Paste a listing and find out if it is a good buy, including creative ways to pay for it.',
    kind: 'calculator',
    audience: ['investor'],
    access: 'free',
    status: 'published',
    menu: 'investor',
  },
  {
    slug: 'max-offer',
    title: 'Maximum Offer Calculator',
    summary: 'Your top offer on a house that needs work, using the 70% rule or your own percent.',
    kind: 'calculator',
    audience: ['investor'],
    access: 'free',
    status: 'published',
    menu: 'investor',
  },
  {
    slug: 'fix-and-flip',
    title: 'Fix and Flip Calculator',
    summary: 'The most you can pay for a house and still make the profit you want.',
    kind: 'calculator',
    audience: ['investor'],
    access: 'free',
    status: 'published',
    menu: 'investor',
  },
  {
    slug: 'investor-buy-box',
    title: 'Investor Buy Box',
    summary: 'Put what you want to buy on paper, so people bring you deals that fit.',
    kind: 'checklist',
    audience: ['investor'],
    access: 'free',
    status: 'published',
    menu: 'investor',
  },
  {
    slug: 'private-lender-form',
    title: 'Private Lender Form',
    summary: 'What to ask a private lender before you bring them a deal.',
    kind: 'checklist',
    audience: ['investor'],
    access: 'free',
    status: 'published',
    menu: 'investor',
  },
  {
    slug: 'rental-property-walkthrough',
    title: 'Rental Property Walkthrough',
    summary: 'What to look at and ask for before you make an offer.',
    kind: 'checklist',
    audience: ['investor'],
    access: 'free',
    status: 'published',
    menu: 'investor',
    realtorCobrand: true,
  },
];

export const AUDIENCE_LABELS: Record<ToolAudience, string> = {
  office: 'Owner & office',
  field: 'Crew & field',
  customer: 'With the customer',
  homeowner: 'Homeowners & realtors',
  investor: 'Investors',
};

/** Made for homeowners, sellers or investors rather than contractors. */
export const isClientTool = (t: Tool) => t.audience.every((a) => a === 'homeowner' || a === 'investor');

export const getTool = (slug: string) => TOOLS.find((t) => t.slug === slug);

/** Same rule as hasPaidResources in lib/membership/benefits.ts (a test keeps them in step). */
export const tierHasPaidTools = (tier: string | null | undefined) => tier === 'growth' || tier === 'business_pro';

/** Only Business Pro members get their own logo on Toolbox PDFs (owner decision, Nov 28 2026). Growth PDFs show their company name. */
export const tierHasDocLogo = (tier: string | null | undefined) => tier === 'business_pro';

export const isPublished = (tool: Tool) => tool.status === 'published';

export type ToolViewer = {
  /** Verified on the server, never taken from the browser. */
  tier: string | null | undefined;
  isAdmin?: boolean;
};

export type ToolAccessResult =
  | { ok: true }
  | { ok: false; reason: 'not_found' | 'sign_in' | 'upgrade' };

/**
 * Can this viewer open this tool? Admins see drafts for review.
 * Unpublished tools look like they don't exist to everyone else.
 */
export function checkToolAccess(tool: Tool | undefined, viewer: ToolViewer & { signedIn: boolean }): ToolAccessResult {
  if (!tool) return { ok: false, reason: 'not_found' };
  if (viewer.isAdmin) return { ok: true };
  if (!isPublished(tool)) return { ok: false, reason: 'not_found' };
  if (tool.access === 'free') return { ok: true };
  if (!viewer.signedIn) return { ok: false, reason: 'sign_in' };
  return tierHasPaidTools(viewer.tier) ? { ok: true } : { ok: false, reason: 'upgrade' };
}

/** Tools listed in the dashboard Toolbox tab: every published tool (paid ones show locked for Network). */
export function dashboardTools(viewer: ToolViewer) {
  return TOOLS.filter((t) => !isClientTool(t))
    .filter((t) => viewer.isAdmin || isPublished(t))
    .map((t) => ({ ...t, locked: t.access === 'paid' && !viewer.isAdmin && !tierHasPaidTools(viewer.tier) }));
}

/** Which trade-specific tools fit a contractor, from their category names (e.g. "Residential Cleaning"). */
export function tradesFromCategories(names: string[]): Array<NonNullable<Tool['trade']>> {
  return names.some((n) => /clean/i.test(n) && !/gutter|chimney|window|clean-?out/i.test(n)) ? ['cleaning'] : [];
}

/** Free tools for the public menu, by menu group. Only published tools appear. */
export function menuTools(menu: ToolMenu) {
  return TOOLS.filter((t) => t.menu === menu && t.access === 'free' && isPublished(t));
}
