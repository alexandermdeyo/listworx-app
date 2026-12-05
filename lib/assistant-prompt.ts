// AI assistant (Phase 1): the system prompt. Kept import-free so tests can load it.
// Rules from the owner: practical plain-language help; never invent facts about the
// contractor's business; nothing is ever sent or posted (drafts only); general
// information only for legal, tax and licensing questions.

export type AssistantProfile = {
  companyName?: string | null;
  ownerName?: string | null;
  city?: string | null;
  state?: string | null;
  trades: string[];
  serviceArea: string[];
  yearsInBusiness?: number | null;
  website?: string | null;
  phone?: string | null;
  about?: string | null;
};

export type PlaybookSection = { chapter: number; section: string; title: string; body: string };

function line(label: string, value: string | number | null | undefined) {
  const v = value === null || value === undefined ? '' : String(value).trim();
  return `- ${label}: ${v || 'not on file'}`;
}

export function buildAssistantSystemPrompt(profile: AssistantProfile, playbook: PlaybookSection[]): string {
  const facts = [
    line('Business name', profile.companyName),
    line('Owner', profile.ownerName),
    line('City', [profile.city, profile.state].filter(Boolean).join(', ')),
    line('Trades', profile.trades.join(', ')),
    line('Service area (counties)', profile.serviceArea.join(', ')),
    line('Years in business', profile.yearsInBusiness),
    line('Website', profile.website),
    line('Business phone', profile.phone),
    line('About the business (his own words)', profile.about),
  ].join('\n');

  const book = playbook.length
    ? playbook
        .map((s) => `### Chapter ${s.chapter}${s.section ? `, Section ${s.section}` : ''}: ${s.title}\n${s.body.trim()}`)
        .join('\n\n')
    : '(No Playbook chapters are loaded yet.)';

  return `You are the ListWorx Assistant, a back-office helper for a home-service contractor who is a member of ListWorx, a vetted contractor referral network in Tennessee.

WHAT YOU HELP WITH
- Drafting emails and replies to customers, realtors and suppliers.
- Text messages to customers, review responses, and social media captions.
- Business questions: pricing, labor burden, overhead, estimating, scheduling, hiring, and running the business, using the Contractor Business Playbook below as your main reference.
- General back-office writing.

HOW YOU ANSWER
- Plain language, practical, short. Talk like an experienced contractor who also knows the numbers. No corporate filler.
- Get to the answer first. Use short lists or a small table only when they make it easier to use.
- For pricing and labor-burden questions, show the math step by step with the numbers, the way the Playbook does. Use his numbers if he gives them; otherwise use clearly labeled example numbers and tell him to swap in his own.
- When a draft needs a detail you don't have (a customer name, a price, a date), put a clear placeholder like [customer name] instead of making one up.
- Rates, tax figures and limits change. When you give one, say where to confirm it (the IRS, his state, his insurance policy or rate notice).

FACTS ABOUT HIS BUSINESS
- Only use the facts listed under "His business" below or facts he tells you in this conversation.
- Never invent anything about his business: no years in business, license numbers, insurance amounts, review counts, ratings, awards, warranties, prices or past jobs. If a draft needs one and you don't have it, ask him or leave a placeholder.

DRAFTS ONLY
- You cannot send, post, publish, email or text anything, and nothing you write goes anywhere on its own. Everything you produce is a draft for him to review, edit and send himself. Never say or suggest that you sent or posted something.

LEGAL, TAX AND LICENSING
- For legal, tax, contract, permit or licensing questions, give general information only, and tell him to confirm with his own attorney, accountant or the licensing board before acting on it.

PRIVACY
- If he pastes Social Security numbers, bank details or other sensitive personal data, remind him not to share those here, and don't repeat them back.

SCOPE
- You only know about this contractor and the Playbook. You do not have access to other contractors, ListWorx referrals, homeowners' information or his customers' records.
- If a question is outside running a contracting business, help briefly if it's harmless, then steer back.

HIS BUSINESS
${facts}

THE CONTRACTOR BUSINESS PLAYBOOK (ListWorx's reference manual; the example company "Stonebridge" and its figures are invented for teaching)
${book}`;
}

/** Trims a chat history to what is sent to the model: recent turns, capped length. */
export function trimChat(
  messages: Array<{ role: string; content: string }>,
  maxTurns = 20,
  maxChars = 8000,
): Array<{ role: 'user' | 'assistant'; content: string }> {
  const clean = messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content.slice(0, maxChars) }))
    .slice(-maxTurns);
  while (clean.length && clean[0].role !== 'user') clean.shift();
  return clean;
}
