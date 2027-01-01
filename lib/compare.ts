/**
 * Facts behind the comparison pages. Every competitor line must match its source.
 * Re-check the sources and update CHECKED_ON before changing anything here.
 */
export const CHECKED_ON = 'January 1, 2027';

export type Row = { label: string; them: string; us: string };
export type Comparison = {
  slug: string;
  name: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  rows: Row[];
  theyFit: string;
  weFit: string;
  note?: { text: string; href: string; linkLabel: string };
  sources: { label: string; href: string }[];
};

const US = {
  pay: 'Flat membership: $0, $199, or $299 a month. No per-lead fees.',
  count: 'Up to three contractors per request.',
  info: 'You get an email saying we referred you. The homeowner gets your information and decides who to call.',
  lose: 'You owe nothing extra. A referral never costs you money.',
  tier: 'Every plan gets equal consideration. Paying more never buys placement.',
};

const ANGI_FAQ = { label: 'Angi help center: leads and opportunities FAQ', href: 'https://intercom.help/angi/en/articles/6221483' };
const WE_FIT =
  'You are licensed where your trade requires it, you carry insurance, and you would rather have a few real calls than a pile of contacts to chase. ListWorx is new and only in Middle Tennessee, so we can’t promise volume. Network is free, so it costs nothing to find out.';

export const COMPARISONS: Comparison[] = [
  {
    slug: 'angi',
    name: 'Angi',
    title: 'ListWorx vs. Angi for Contractors: Flat Monthly or Pay Per Lead',
    description: 'How ListWorx and Angi compare for contractors: what you pay, how many pros get the same request, and what happens when you lose the job.',
    h1: 'ListWorx vs. Angi',
    intro: 'Angi charges you for the lead. ListWorx charges a flat monthly membership, or nothing at all. Here is what that means when the phone doesn’t ring back.',
    rows: [
      { label: 'How you pay', them: 'Per lead. Angi says fees change with the task, the location, and demand. It doesn’t publish prices.', us: US.pay },
      { label: 'Who else gets it', them: 'Up to five pros per request.', us: US.count },
      { label: 'If you don’t win the job', them: 'You still pay. Angi charges for a lead whether or not you open it or respond.', us: US.lose },
      { label: 'What you receive', them: 'The homeowner’s name, location, project details, and contact information.', us: US.info },
      { label: 'Does paying more move you up?', them: 'Angi sells advertising for more visibility.', us: US.tier },
    ],
    theyFit: 'You want a big national platform, you have someone answering the phone all day, and you track your cost per booked job closely.',
    weFit: WE_FIT,
    sources: [ANGI_FAQ, { label: 'Housecall Pro: what Angi costs contractors', href: 'https://www.housecallpro.com/?p=9080' }],
  },
  {
    slug: 'homeadvisor',
    name: 'HomeAdvisor',
    title: 'ListWorx vs. HomeAdvisor for Contractors: What Changed and What It Costs',
    description: 'HomeAdvisor Pro is now Angi Leads. See how its pay-per-lead model compares with a flat monthly contractor network in Middle Tennessee.',
    h1: 'ListWorx vs. HomeAdvisor',
    intro: 'If you’re looking for HomeAdvisor Pro, it’s called Angi Leads now. The model is the same idea: you pay for each lead, and other pros get it too.',
    rows: [
      { label: 'How you pay', them: 'Per lead, through Angi Leads.', us: US.pay },
      { label: 'Who else gets it', them: 'Up to five pros per request.', us: US.count },
      { label: 'If you don’t win the job', them: 'You still pay for the lead.', us: US.lose },
      { label: 'What you receive', them: 'The homeowner’s contact and project details.', us: US.info },
    ],
    theyFit: 'You already have an Angi Leads account that pays for itself and you know your numbers.',
    weFit: WE_FIT,
    note: {
      text: 'In January 2023 the FTC announced an order requiring HomeAdvisor to pay up to $7.2 million over how it marketed its leads to contractors. The order became final that April.',
      href: 'https://www.ftc.gov/legal-library/browse/cases-proceedings/1923106-homeadvisor-matter',
      linkLabel: 'Read the FTC case page',
    },
    sources: [{ label: 'HomeAdvisor: HomeAdvisor Pro is now Angi Leads', href: 'https://prohelp.homeadvisor.com/welcome' }, ANGI_FAQ],
  },
  {
    slug: 'thumbtack',
    name: 'Thumbtack',
    title: 'ListWorx vs. Thumbtack for Contractors: Flat Monthly or Pay Per Lead',
    description: 'How ListWorx and Thumbtack compare for contractors: lead prices, how many pros see the same job, refunds, and what you pay when you lose.',
    h1: 'ListWorx vs. Thumbtack',
    intro: 'Thumbtack lets you set your own lead price, which is better than guessing. You still pay when the customer reaches out, not when you win the job.',
    rows: [
      { label: 'How you pay', them: 'Per lead for most work, at a price you set for each service.', us: US.pay },
      { label: 'Who else gets it', them: 'Up to five pros in the first four hours, and more after that.', us: US.count },
      { label: 'If you don’t win the job', them: 'You still pay for the lead. Some leads that never reply can be refunded if you follow their steps.', us: US.lose },
      { label: 'Where it works', them: 'Across the United States.', us: 'Middle Tennessee, adding markets one at a time.' },
    ],
    theyFit: 'You need work outside Middle Tennessee, or you do small jobs where a low lead price still leaves you a profit.',
    weFit: WE_FIT,
    sources: [
      { label: 'Thumbtack help: pay for leads', href: 'https://help.thumbtack.com/article/pay-for-leads' },
      { label: 'Thumbtack help: refund policy', href: 'https://help.thumbtack.com/article/refund-policy' },
      { label: 'involve.me: how Thumbtack charges contractors', href: 'https://www.involve.me/blog/is-thumbtack-worth-it-for-contractors' },
    ],
  },
];

export const getComparison = (slug: string) => COMPARISONS.find((c) => c.slug === slug);
