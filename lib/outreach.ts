// Admin outreach helpers. Import-free so tests can load them.

export type ProspectLike = { name?: string | null; company?: string | null; trade?: string | null; county?: string | null; city?: string | null };

export const MERGE_FIELDS = ['first_name', 'name', 'company', 'trade', 'county', 'city'] as const;

/** Fills {first_name}, {company} and friends. A missing value becomes a sensible fallback, never "undefined". */
export function renderTemplate(template: string, p: ProspectLike): string {
  const first = String(p.name || '').trim().split(/\s+/)[0] || '';
  const values: Record<string, string> = {
    first_name: first || 'there',
    name: String(p.name || '').trim() || 'there',
    company: String(p.company || '').trim() || 'your business',
    trade: String(p.trade || '').trim() || 'your trade',
    county: String(p.county || '').trim() || 'your area',
    city: String(p.city || '').trim() || 'your area',
  };
  return template.replace(/\{(\w+)\}/g, (m, key) => (key in values ? values[key] : m));
}

export const OUTREACH_MAILING_ADDRESS = 'ListWorx, 2147 Springdale Lane, Apt F104, Gallatin, TN 37066';

/** Required by CAN-SPAM: who it's from, the postal address, and a working opt-out. */
export function outreachFooterText(unsubscribeUrl: string) {
  return `\n\n--\nListWorx, a vetted contractor referral network in Tennessee.\n${OUTREACH_MAILING_ADDRESS}\nDon't want these emails? Unsubscribe: ${unsubscribeUrl}`;
}

const HEADER_ALIASES: Record<string, string[]> = {
  name: ['name', 'contact', 'contact name', 'owner', 'owner name', 'full name', 'first name'],
  company: ['company', 'business', 'business name', 'company name', 'organization'],
  trade: ['trade', 'category', 'service', 'services', 'specialty', 'type'],
  county: ['county'],
  city: ['city', 'town'],
  state: ['state'],
  email: ['email', 'e-mail', 'email address'],
  phone: ['phone', 'phone number', 'mobile', 'cell', 'telephone'],
  website: ['website', 'site', 'url', 'web'],
  notes: ['notes', 'note', 'comments'],
  status: ['status'],
  last_contacted_at: ['last contacted', 'emailed on', 'date emailed', 'contacted', 'last emailed'],
};

/** Maps spreadsheet headers to prospect fields. Unknown columns are ignored. */
export function mapHeaders(headers: string[]): Record<number, string> {
  const out: Record<number, string> = {};
  headers.forEach((h, i) => {
    const key = h.trim().toLowerCase().replace(/[_]+/g, ' ');
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (aliases.includes(key) && !Object.values(out).includes(field)) { out[i] = field; break; }
    }
  });
  return out;
}

/** Small CSV parser: quoted fields, commas and newlines inside quotes. */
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
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((v) => v.trim())) rows.push(row);
  return rows;
}

export const PROSPECT_STATUSES = ['new', 'emailed', 'replied', 'signed_up', 'not_interested', 'do_not_contact'] as const;

export function normalizeStatus(s: string | null | undefined): string {
  const v = String(s || '').trim().toLowerCase().replace(/\s+/g, '_');
  if ((PROSPECT_STATUSES as readonly string[]).includes(v)) return v;
  if (/sent|emailed|contacted/.test(v)) return 'emailed';
  if (/unsub|do_not|dnc/.test(v)) return 'do_not_contact';
  return 'new';
}

export const isEmail = (e: string | null | undefined) => !!e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
