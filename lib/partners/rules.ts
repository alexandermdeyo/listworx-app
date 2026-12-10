/**
 * Partner program rules (Nov 29 2026). Framework-free so they can be tested.
 * Partners are the companies in promo_partners: suppliers, brokerages, media
 * and others who pay ListWorx for exposure to homeowners and contractors.
 */

export const PLACEMENTS = ['home', 'contractors', 'partner_page', 'dashboard', 'other'] as const;
export type Placement = (typeof PLACEMENTS)[number];

export const PLACEMENT_LABELS: Record<Placement, string> = {
  home: 'Home page',
  contractors: 'Contractor page',
  partner_page: 'Partner page',
  dashboard: 'Contractor dashboards',
  other: 'Other',
};

export const PARTNER_TYPES = ['supplier', 'brokerage', 'media', 'other'] as const;
export type PartnerType = (typeof PARTNER_TYPES)[number];

export const PARTNER_TYPE_LABELS: Record<PartnerType, string> = {
  supplier: 'Supplier',
  brokerage: 'Brokerage',
  media: 'Media',
  other: 'Partner',
};

/** Categories contractors filter by in the dashboard. */
export const PARTNER_CATEGORIES = [
  'Paint and supplies',
  'Building materials',
  'Tools and equipment',
  'Cleaning supplies',
  'Insurance and finance',
  'Software and marketing',
  'Media and photography',
  'Vehicles and fleet',
  'Other',
] as const;

export const normalizePlacement = (v: unknown): Placement =>
  (PLACEMENTS as readonly string[]).includes(String(v)) ? (String(v) as Placement) : 'other';

export const normalizePartnerType = (v: unknown): PartnerType =>
  (PARTNER_TYPES as readonly string[]).includes(String(v)) ? (String(v) as PartnerType) : 'other';

export type PartnerWindow = {
  is_visible?: boolean | null;
  logo_url?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
};

/** Shown publicly only while visible, with a logo, inside its start/end dates. */
export function isPartnerLive(p: PartnerWindow, now: Date = new Date()): boolean {
  if (p.is_visible !== true) return false;
  if (!String(p.logo_url || '').trim()) return false;
  const t = now.getTime();
  if (p.starts_at && Date.parse(p.starts_at) > t) return false;
  if (p.ends_at && Date.parse(p.ends_at) <= t) return false;
  return true;
}

/** Only real web links leave the site through the click counter. */
export function safePartnerLink(url: string | null | undefined): string | null {
  const v = String(url || '').trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** Crawlers and link previews are not people; they are not counted. */
export const isBotUserAgent = (ua: string | null | undefined) =>
  !ua || /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|slackbot|discord|curl|wget|python|headless/i.test(ua);

/**
 * Dashboard order for a contractor: featured partners first, then partners
 * that serve the contractor's trades, then the rest in the admin's order.
 */
export function sortForContractor<T extends { is_featured?: boolean | null; trades?: string[] | null; display_order?: number | null; name?: string }>(
  partners: T[],
  contractorTrades: string[],
): Array<T & { matchesTrade: boolean }> {
  const mine = new Set(contractorTrades.map((t) => t.toLowerCase()));
  return partners
    .map((p) => ({ ...p, matchesTrade: (p.trades || []).some((t) => mine.has(t.toLowerCase())) }))
    .sort(
      (a, b) =>
        Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)) ||
        Number(b.matchesTrade) - Number(a.matchesTrade) ||
        (a.display_order ?? 0) - (b.display_order ?? 0) ||
        String(a.name || '').localeCompare(String(b.name || '')),
    );
}

/**
 * Does this partner serve the contractor's area? A partner with no counties picked serves everywhere.
 * A contractor with no counties on file sees every partner, so nobody ends up with an empty tab.
 */
export function servesContractorArea(partnerCountyIds: string[] | null | undefined, contractorCountyIds: string[]): boolean {
  const mine = (partnerCountyIds || []).map(String);
  if (!mine.length || !contractorCountyIds.length) return true;
  const theirs = new Set(contractorCountyIds.map(String));
  return mine.some((c) => theirs.has(c));
}

/** Click totals for a partner report: by month (YYYY-MM, Central time) and by placement. */
export function summarizeClicks(rows: Array<{ placement: string; clicked_at: string; contractor_id?: string | null }>) {
  const byMonth: Record<string, number> = {};
  const byPlacement: Record<string, number> = {};
  let fromContractors = 0;
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit' });
  for (const r of rows) {
    const m = fmt.format(new Date(r.clicked_at)).slice(0, 7);
    byMonth[m] = (byMonth[m] || 0) + 1;
    byPlacement[r.placement] = (byPlacement[r.placement] || 0) + 1;
    if (r.contractor_id) fromContractors += 1;
  }
  return { total: rows.length, byMonth, byPlacement, fromContractors };
}

/** Fields a partner may ask to change from their dashboard (admin approves). */
export const PARTNER_EDITABLE = ['description', 'link_url', 'member_perk', 'perk_code', 'contact_name', 'contact_email', 'logo_url'] as const;
export type PartnerEditable = (typeof PARTNER_EDITABLE)[number];
const EDIT_LIMITS: Record<PartnerEditable, number> = {
  description: 400, link_url: 300, member_perk: 200, perk_code: 80, contact_name: 120, contact_email: 200, logo_url: 500,
};

/**
 * Cleans a partner's requested changes: only known fields, trimmed, length
 * limited, links checked. Returns null when nothing valid changed.
 */
export function cleanPartnerEdit(raw: Record<string, unknown>, current: Partial<Record<PartnerEditable, string | null>> = {}) {
  const out: Partial<Record<PartnerEditable, string | null>> = {};
  for (const key of PARTNER_EDITABLE) {
    if (!(key in raw)) continue;
    let v: string | null = String(raw[key] ?? '').trim().slice(0, EDIT_LIMITS[key]) || null;
    if (v && key === 'link_url') v = safePartnerLink(v);
    if (v && key === 'contact_email') v = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v.toLowerCase() : null;
    if (v && key === 'logo_url' && !/^https:\/\//i.test(v)) v = null;
    if ((current[key] ?? null) !== v) out[key] = v;
  }
  return Object.keys(out).length ? out : null;
}

/** Which approved changes go to the public row and which to the private one. */
export function splitPartnerEdit(changes: Partial<Record<PartnerEditable, string | null>>) {
  const pub: Record<string, string | null> = {};
  const priv: Record<string, string | null> = {};
  for (const [k, v] of Object.entries(changes)) {
    if (k === 'perk_code' || k === 'contact_name' || k === 'contact_email') priv[k] = v ?? null;
    else pub[k] = v ?? null;
  }
  return { pub, priv };
}
