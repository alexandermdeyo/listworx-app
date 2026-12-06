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

export type RatingFact = { rating: string; count: string; source: string | null };

/**
 * Pulls ratings and review counts out of research notes, as written there
 * ("4.9 stars, 1,739 Google reviews", "Rating 5.0 (8 reviews)", "5.0 from 6 Angi reviews").
 * Up to three, one per source. Nothing is computed or rounded: the numbers are the note's own.
 */
export function extractRatings(notes: string | null | undefined): RatingFact[] {
  if (!notes) return [];
  const re = /([1-5]\.\d{1,2})\s*(?:-?\s*stars?|\/5)?[^.;]{0,40}?(\d[\d,]*)\s*(Google|Yelp|Angi|HomeAdvisor|Thumbtack|BBB|Facebook|Houzz|Nextdoor)?\s*(?:customer\s+|verified\s+)?reviews/gi;
  const out: RatingFact[] = [];
  const seen = new Set<string>();
  for (const m of notes.matchAll(re)) {
    const before = notes.slice(Math.max(0, (m.index ?? 0) - 25), m.index ?? 0);
    const sourceRe = /(Google|Yelp|Angi|HomeAdvisor|Thumbtack|BBB|Facebook|Houzz|Nextdoor)/i;
    const source = m[3] || sourceRe.exec(m[0])?.[1] || sourceRe.exec(before)?.[1] || null;
    const about = /\babout\s+$/i.test(m[0].slice(0, m[0].lastIndexOf(m[2])));
    const key = (source || '').toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ rating: m[1], count: about ? `about ${m[2]}` : m[2], source });
    if (out.length === 3) break;
  }
  return out;
}
