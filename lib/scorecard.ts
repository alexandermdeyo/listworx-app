/**
 * ListWorx Contractor Business Growth Scorecard: questions and scoring.
 * Framework-free so the page, the API and the tests all use the same rules.
 *
 * Scores come only from the contractor's own answers. No benchmark or
 * industry statistics are implied or invented. (Owner rule: never fabricate stats.)
 */

export type AreaId = 'reputation' | 'marketing' | 'numbers' | 'trust' | 'systems' | 'growth';

export type Area = {
  id: AreaId;
  name: string;
  /** What a low score in this area usually means, in plain words. */
  gap: string;
  /** Practical next steps the contractor can take on their own. */
  steps: string[];
  /** How ListWorx helps with this area. Only services that exist today. */
  listworx: string;
};

export type Option = { label: string; points: number };
export type Question = { id: string; area: AreaId; text: string; options: Option[] };

export const AREAS: Area[] = [
  {
    id: 'reputation',
    name: 'Reputation & Reviews',
    gap: 'Homeowners check reviews before they ever call. A thin or quiet review profile costs you jobs you never hear about.',
    steps: [
      'Ask every happy customer for a Google review on the day you finish the job.',
      'Send the review link by text so it takes them one tap.',
      'Reply to every review, good or bad, within a few days.',
    ],
    listworx:
      'ListWorx reviews are tied to confirmed referral jobs, so the reputation you build on the network comes from real work.',
  },
  {
    id: 'marketing',
    name: 'Marketing & Lead Flow',
    gap: 'If most of your work comes from one source, a slow month there means a slow month for you.',
    steps: [
      'Claim and fill out your Google Business Profile with photos of real jobs.',
      'Post finished work on Facebook or Instagram at least once a week.',
      'Track where every new customer heard about you.',
    ],
    listworx:
      'Network membership puts you in front of homeowners and realtors in your counties for free. Business Pro adds two custom branded social posts a month and the full Flyer Builder.',
  },
  {
    id: 'numbers',
    name: 'Pricing & Numbers',
    gap: 'Guessing on bids is how busy contractors end up broke. If you do not know your real cost per job, you cannot know your profit.',
    steps: [
      'Write down your true hourly cost, including truck, insurance and your own pay.',
      'Use one estimating sheet for every bid so numbers stay consistent.',
      'Compare each finished job against its estimate.',
    ],
    listworx:
      'Growth membership adds advanced business manuals, templates and marketing resources to help you run your business by the numbers.',
  },
  {
    id: 'trust',
    name: 'Credentials & Paperwork',
    gap: 'Missing paperwork or handshake deals scare off the customers who pay best, and leave you exposed when something goes wrong.',
    steps: [
      'Keep your insurance certificate (and license, if your trade requires one) current and easy to send.',
      'Put every job in writing: scope, price, timeline and payment terms.',
      'Set calendar reminders 60 days before anything expires.',
    ],
    listworx:
      'Every member is reviewed against the IronClad Standards, and your dashboard warns you before documents expire.',
  },
  {
    id: 'systems',
    name: 'Systems & Follow-up',
    gap: 'Estimates that never get a follow-up and invoices that go out late are money left on the table.',
    steps: [
      'Follow up on every estimate within three days.',
      'Use one app or one notebook for your schedule, not five places.',
      'Send invoices the day the job is finished.',
    ],
    listworx:
      'Your ListWorx dashboard keeps referrals, documents and your profile in one place, and Growth adds ready-to-use business templates.',
  },
  {
    id: 'growth',
    name: 'Growth & Brand',
    gap: 'Without a clear look and a plan, growth depends on luck and word of mouth alone.',
    steps: [
      'Pick the one or two job types you want more of, and say so everywhere.',
      'Get real photos and short videos of your crew and finished work.',
      'Set a simple 90-day goal and check it every month.',
    ],
    listworx:
      'ListWorx Media Services can shoot jobsite photos, branding and short-form video for your business, with member pricing on Growth and Business Pro.',
  },
];

export const QUESTIONS: Question[] = [
  {
    id: 'reviews_count',
    area: 'reputation',
    text: 'How many Google reviews does your business have?',
    options: [
      { label: 'None yet, or I’m not sure', points: 0 },
      { label: '1 to 10', points: 1 },
      { label: '11 to 50', points: 2 },
      { label: 'More than 50', points: 3 },
    ],
  },
  {
    id: 'reviews_ask',
    area: 'reputation',
    text: 'How often do you ask customers for a review?',
    options: [
      { label: 'Never', points: 0 },
      { label: 'Once in a while', points: 1 },
      { label: 'Most jobs', points: 2 },
      { label: 'Every job, with a link I send them', points: 3 },
    ],
  },
  {
    id: 'lead_sources',
    area: 'marketing',
    text: 'Where does most of your work come from?',
    options: [
      { label: 'I’m mostly waiting on the phone to ring', points: 0 },
      { label: 'Word of mouth only', points: 1 },
      { label: 'Word of mouth plus one other steady source', points: 2 },
      { label: 'Several steady sources I can count on', points: 3 },
    ],
  },
  {
    id: 'online_presence',
    area: 'marketing',
    text: 'What does your business have online?',
    options: [
      { label: 'Nothing yet', points: 0 },
      { label: 'A Facebook page or a listing', points: 1 },
      { label: 'A Google Business Profile I keep updated', points: 2 },
      { label: 'Google profile, website and social I post to regularly', points: 3 },
    ],
  },
  {
    id: 'pricing',
    area: 'numbers',
    text: 'How do you price a job?',
    options: [
      { label: 'Gut feel, or whatever the other guy charges', points: 0 },
      { label: 'A rough rate I adjust as I go', points: 1 },
      { label: 'Materials plus labor with a set markup', points: 2 },
      { label: 'From my real costs, overhead and target profit', points: 3 },
    ],
  },
  {
    id: 'profit',
    area: 'numbers',
    text: 'Do you know your profit on a typical job?',
    options: [
      { label: 'No idea', points: 0 },
      { label: 'I have a rough guess', points: 1 },
      { label: 'I check it on bigger jobs', points: 2 },
      { label: 'Yes, I track it on every job', points: 3 },
    ],
  },
  {
    id: 'insurance',
    area: 'trust',
    text: 'How are your insurance and licensing?',
    options: [
      { label: 'Not set up yet', points: 0 },
      { label: 'I have some coverage, but it’s not current or complete', points: 1 },
      { label: 'Current, but I’d have to dig to find the paperwork', points: 2 },
      { label: 'Current, with certificates ready to send today', points: 3 },
    ],
  },
  {
    id: 'contracts',
    area: 'trust',
    text: 'How do you agree on a job with a customer?',
    options: [
      { label: 'A handshake or a text', points: 0 },
      { label: 'A quote, but no written agreement', points: 1 },
      { label: 'A written estimate they approve', points: 2 },
      { label: 'A written contract with scope, price and payment terms', points: 3 },
    ],
  },
  {
    id: 'follow_up',
    area: 'systems',
    text: 'When you send an estimate and don’t hear back, what happens?',
    options: [
      { label: 'Nothing, I move on', points: 0 },
      { label: 'I follow up if I remember', points: 1 },
      { label: 'I usually follow up within a week', points: 2 },
      { label: 'Every estimate gets a scheduled follow-up', points: 3 },
    ],
  },
  {
    id: 'scheduling',
    area: 'systems',
    text: 'How do you keep track of jobs, schedules and invoices?',
    options: [
      { label: 'In my head', points: 0 },
      { label: 'Notes, texts and a calendar here and there', points: 1 },
      { label: 'One calendar plus a separate invoicing app', points: 2 },
      { label: 'One system for scheduling, estimates and invoices', points: 3 },
    ],
  },
  {
    id: 'brand',
    area: 'growth',
    text: 'Do you have real photos or videos of your work and crew?',
    options: [
      { label: 'No', points: 0 },
      { label: 'A few phone pictures', points: 1 },
      { label: 'A decent collection I use sometimes', points: 2 },
      { label: 'Professional photos or video I use in my marketing', points: 3 },
    ],
  },
  {
    id: 'plan',
    area: 'growth',
    text: 'Do you have a goal for the next 12 months?',
    options: [
      { label: 'Just trying to stay busy', points: 0 },
      { label: 'A general idea', points: 1 },
      { label: 'A clear goal in my head', points: 2 },
      { label: 'A written goal I check regularly', points: 3 },
    ],
  },
];

/** Not scored. Helps the follow-up conversation. */
export const READINESS_OPTIONS = [
  'I want more work right away',
  'I want to grow over the next few months',
  'I’m at capacity and want better jobs, not more',
  'Just curious',
] as const;

export const MAX_POINTS = QUESTIONS.reduce((n, q) => n + Math.max(...q.options.map((o) => o.points)), 0);

export type Tier = { id: 'foundation' | 'building' | 'growing' | 'established'; label: string; summary: string };

export const TIERS: Array<Tier & { min: number }> = [
  {
    min: 80,
    id: 'established',
    label: 'Established',
    summary: 'You run your business like a business. The work now is staying consistent and growing on purpose.',
  },
  {
    min: 60,
    id: 'growing',
    label: 'Growing',
    summary: 'You have a solid base. Tightening a couple of areas could turn good months into steady ones.',
  },
  {
    min: 35,
    id: 'building',
    label: 'Building',
    summary: 'You do good work, and a few simple systems would help more people find you and pay you what it’s worth.',
  },
  {
    min: 0,
    id: 'foundation',
    label: 'Laying the Foundation',
    summary: 'Every contractor starts here. A few basics will make the biggest difference the fastest.',
  },
];

export type AreaScore = { area: Area; points: number; max: number; pct: number };
export type ScoreResult = {
  points: number;
  max: number;
  pct: number;
  tier: Tier;
  areas: AreaScore[];
  /** The two weakest areas, lowest first. */
  focus: AreaScore[];
  /** True when every question was answered with a valid option. */
  complete: boolean;
};

/** answers: question id -> chosen option index. Unknown ids and bad indexes are ignored. */
export function scoreAnswers(answers: Record<string, unknown>): ScoreResult {
  let points = 0;
  let answered = 0;
  const byArea = new Map<AreaId, { points: number; max: number }>();
  for (const a of AREAS) byArea.set(a.id, { points: 0, max: 0 });

  for (const q of QUESTIONS) {
    const max = Math.max(...q.options.map((o) => o.points));
    const entry = byArea.get(q.area)!;
    entry.max += max;
    const idx = answers[q.id];
    if (typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && idx < q.options.length) {
      const p = q.options[idx].points;
      entry.points += p;
      points += p;
      answered += 1;
    }
  }

  const pct = Math.round((points / MAX_POINTS) * 100);
  const { min: _min, ...tier } = TIERS.find((t) => pct >= t.min)!;
  const areas: AreaScore[] = AREAS.map((area) => {
    const s = byArea.get(area.id)!;
    return { area, points: s.points, max: s.max, pct: s.max ? Math.round((s.points / s.max) * 100) : 0 };
  });
  const focus = [...areas].sort((a, b) => a.pct - b.pct || AREAS.indexOf(a.area) - AREAS.indexOf(b.area)).slice(0, 2);

  return { points, max: MAX_POINTS, pct, tier, areas, focus, complete: answered === QUESTIONS.length };
}
