// Call tracker: shared rules. Import-free so tests can load it.

export const OUTCOMES = [
  { key: 'applied', label: 'Applied' },
  { key: 'thinking', label: 'Thinking about it' },
  { key: 'call_back', label: 'Call back' },
  { key: 'no_answer', label: 'No answer' },
  { key: 'not_interested', label: 'Not interested' },
] as const;

export type OutcomeKey = (typeof OUTCOMES)[number]['key'];

export const outcomeLabel = (key: string | null | undefined) => OUTCOMES.find((o) => o.key === key)?.label || '';
export const isOutcome = (key: unknown): key is OutcomeKey => OUTCOMES.some((o) => o.key === key);

/** Subject format Alex asked for, exactly. */
export function outcomeSubject(company: string, outcome: string) {
  return `Call outcome: ${company} — ${outcomeLabel(outcome)}`;
}

/** Plain-text body of the outcome email. The note is included word for word. */
export function outcomeEmailText(input: { company: string; outcome: string; callbackDate?: string | null; note?: string | null; contact?: string | null; phone?: string | null; town?: string | null; loggedAt: string }) {
  const lines = [
    `Company: ${input.company}`,
    input.contact ? `Contact: ${input.contact}` : null,
    input.phone ? `Phone: ${input.phone}` : null,
    input.town ? `Town: ${input.town}` : null,
    `Outcome: ${outcomeLabel(input.outcome)}`,
    input.outcome === 'call_back' ? `Call back on: ${input.callbackDate || '(no date picked)'}` : null,
    `Logged: ${input.loggedAt}`,
    '',
    'Note:',
    input.note && input.note.length ? input.note : '(no note)',
  ];
  return lines.filter((l) => l !== null).join('\n');
}

export type CallItemLike = { id: string; section: string; position: number; outcome: string | null };

/** Progress across a list: how many have an outcome. */
export function callProgress(items: CallItemLike[]) {
  const done = items.filter((i) => !!i.outcome).length;
  return { done, total: items.length };
}

/** The first uncalled name, in section then position order. Sections keep the order they first appear in. */
export function nextUp(items: CallItemLike[], sectionOrder: string[]) {
  const rank = (s: string) => { const i = sectionOrder.indexOf(s); return i === -1 ? 999 : i; };
  return [...items]
    .filter((i) => !i.outcome)
    .sort((a, b) => rank(a.section) - rank(b.section) || a.position - b.position)[0]?.id || null;
}

/** The 16 columns of the contractor sheet, mapped to database fields. */
export const CONTACT_COLUMNS: Record<string, string> = {
  'Business Name': 'business_name',
  Trade: 'trade',
  'Contact Person': 'contact_person',
  Role: 'role',
  Email: 'email',
  Phone: 'phone',
  'Street Address': 'street_address',
  City: 'city',
  State: 'state',
  ZIP: 'zip',
  Website: 'website',
  Instagram: 'instagram',
  Facebook: 'facebook',
  'Already Invited': 'already_invited',
  Source: 'source',
  Notes: 'notes',
};

/** tel: link from a written phone number. */
export const telHref = (phone: string | null | undefined) => (phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '');

export const HANDLING_STATUSES = [
  { key: 'not_contacted', label: 'Not contacted' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'call_list', label: 'On a call list' },
  { key: 'interested', label: 'Interested' },
  { key: 'applied', label: 'Applied' },
  { key: 'member', label: 'Member' },
  { key: 'not_interested', label: 'Not interested' },
  { key: 'do_not_contact', label: 'Do not contact' },
] as const;

export const handlingLabel = (key: string | null | undefined) => HANDLING_STATUSES.find((s) => s.key === key)?.label || 'Not contacted';

/** What a call outcome means for the contact's handling status. */
export function handlingFromOutcome(outcome: string): string {
  if (outcome === 'applied') return 'applied';
  if (outcome === 'thinking' || outcome === 'call_back') return 'interested';
  if (outcome === 'not_interested') return 'not_interested';
  return 'contacted';
}

/** Turns CSV rows (first row = the 16 headers) into contact records, every value exactly as written. */
export function csvRowsToContacts(rows: string[][]): { contacts: Record<string, string | null>[]; missing: string[] } {
  const [header, ...body] = rows;
  const index: Record<string, number> = {};
  header.forEach((h, i) => { index[h.replace(/^﻿/, '').trim()] = i; });
  const missing = Object.keys(CONTACT_COLUMNS).filter((c) => !(c in index));
  const contacts = body.map((r) => {
    const rec: Record<string, string | null> = {};
    for (const [col, field] of Object.entries(CONTACT_COLUMNS)) {
      const v = index[col] === undefined ? '' : r[index[col]] ?? '';
      rec[field] = v === '' ? null : v;
    }
    return rec;
  });
  return { contacts, missing };
}

/** CSV parser: quoted fields with commas, quotes and line breaks inside them. Values are kept exactly. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((v) => v !== '')) rows.push(row);
  return rows;
}

export type RatingFact = { rating: string; count: string | null; source: string | null };

const RATING_SOURCES = /(Google|Yelp|Angi|HomeAdvisor|Thumbtack|BBB|Facebook|Houzz|Nextdoor|Birdeye|Setmore)/i;

/**
 * Pulls ratings and review counts out of research notes, as written there
 * ("4.9 stars, 1,739 Google reviews", "Rating 5, 7 reviews", "4.8 stars (6,800+ reviews)",
 * "5.0 Google rating per website"). Up to three, one per source. Nothing is computed or rounded:
 * the numbers and their qualifiers ("about", "+", "217 to 269") are the note's own. A count is
 * left out when the note gives none. Loose claims like "5-star testimonials" are skipped.
 */
export function extractRatings(notes: string | null | undefined): RatingFact[] {
  if (!notes) return [];
  const out: RatingFact[] = [];
  const seen = new Set<string>();
  const num = /(?<![\d.,/$-])([1-5](?:\.\d{1,2})?)(?!\d|,\d|\.\d|-\s*star)/g;
  let skipUntil = -1;
  for (const m of notes.matchAll(num)) {
    const at = m.index ?? 0;
    if (at < skipUntil) continue;
    const rating = m[1];
    const rest = notes.slice(at + rating.length);
    const after = rest.slice(0, 70).split(/;|\n|\.\s|\)\s*[,;]/)[0];
    const beforeAll = notes.slice(Math.max(0, at - 30), at);
    const before = beforeAll.split(/;|\n|\.\s/).pop() || '';
    const starish = /^\s*(?:\/\s*5\b|out of 5\b|stars?\b|(?:\w+\s+)?(?:star\s+)?rating\b)/i.test(after);
    const ratingWord = /\b(?:rated|rating[s]?)\s*(?:of|is|:)?\s*(?:about\s+|approximately\s+)?$/i.test(before);
    const sourceLead = new RegExp(`${RATING_SOURCES.source}\\s+(?:about\\s+|approximately\\s+)?$`, 'i').test(before) || (RATING_SOURCES.test(before.slice(-22)) && /^\s+(?:from|across|with|stars?|rating)\b/i.test(after));
    const decimal = rating.includes('.');
    if (!(starish || ratingWord || (decimal && sourceLead) || (decimal && /^\s+(?:from|across|with)\s.*\breviews?\b/i.test(after)) || (decimal && /^\s+(?:from|across)\s+(?:about\s+|roughly\s+)?\d/i.test(after) && /\breviews?\b/i.test(notes.slice(Math.max(0, at - 60), at))))) continue;
    if (!sourceLead && !/\b(stars?|reviews?|ratings?|rating|rated)\b|\/\s*5|out of 5/i.test(notes.slice(Math.max(0, at - 60), at) + rating + after)) continue;
    const cm = /(?:(about|approximately|roughly|over|at least|nearly)\s+)?(\d[\d,]*(?:\s+to\s+\d[\d,]*)?)(\+|\s+plus)?\s+(?:[A-Za-z-]+\s+){0,2}?(?:reviews?|ratings)\b/i.exec(after.replace(/^\s*(?:\/\s*5|out of 5)/i, (x) => ' '.repeat(x.length)));
    const cm2 = cm ? null : /^\s*(?:stars?\s+)?(?:from|across)\s+(?:(about|approximately|roughly|over|nearly)\s+)?(\d[\d,]*(?:\s+to\s+\d[\d,]*)?)(\+)?(?![\d.])/i.exec(after);
    let count: string | null = null;
    if (cm2) {
      count = `${cm2[1] ? `${cm2[1].toLowerCase()} ` : ''}${cm2[2]}${cm2[3] ? '+' : ''}`;
      skipUntil = at + rating.length + cm2[0].length;
    } else if (cm) {
      count = `${cm[1] ? `${cm[1].toLowerCase()} ` : ''}${cm[2]}${cm[3] ? '+' : ''}`;
      skipUntil = at + rating.length + cm.index + cm[0].length;
    }
    const leading = new RegExp(`${RATING_SOURCES.source}\\s+(?:about\\s+|approximately\\s+)?$`, 'i').exec(before)?.[1];
    const source = leading || RATING_SOURCES.exec(after.slice(0, cm2 ? cm2[0].length : cm ? cm.index + cm[0].length : 40))?.[1] || RATING_SOURCES.exec(before)?.[1] || null;
    const norm = source ? source[0].toUpperCase() + source.slice(1).toLowerCase() : null;
    const fixed = norm === 'Bbb' ? 'BBB' : norm === 'Homeadvisor' ? 'HomeAdvisor' : norm;
    const key = (fixed || '').toLowerCase();
    if (seen.has(key) || (!fixed && !count && out.length)) continue;
    const same = out.find((f) => f.rating === rating && f.count === count && count !== null);
    if (same) { if (!same.source && fixed && !seen.has(key)) { seen.delete(''); same.source = fixed; seen.add(key); } continue; }
    seen.add(key);
    out.push({ rating, count, source: fixed });
    if (out.length === 3) break;
  }
  return out;
}
