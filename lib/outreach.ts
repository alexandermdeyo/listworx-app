// Admin outreach: shared rules. Import-free so tests can load it.

export type ContactLike = {
  contact_person?: string | null;
  business_name?: string | null;
  trade?: string | null;
  city?: string | null;
};

export const MERGE_FIELDS = ['first_name', 'name', 'company', 'trade', 'city'] as const;

/** Fills {first_name}, {company} and friends. A missing value becomes a plain fallback, never "undefined". Unknown {words} are left alone. */
export function renderTemplate(template: string, c: ContactLike): string {
  const name = String(c.contact_person || '').trim();
  const first = name.split(/\s+/)[0] || '';
  const values: Record<string, string> = {
    first_name: first || 'there',
    name: name || 'there',
    company: String(c.business_name || '').trim() || 'your business',
    trade: String(c.trade || '').trim() || 'your trade',
    city: String(c.city || '').trim() || 'your area',
  };
  return template.replace(/\{(\w+)\}/g, (m, key) => (key in values ? values[key] : m));
}

/** Merge fields in a template that are not supported, so the editor can warn before anything goes out. */
export function unknownMergeFields(template: string): string[] {
  const found = Array.from(template.matchAll(/\{(\w+)\}/g)).map((m) => m[1]);
  return Array.from(new Set(found.filter((f) => !(MERGE_FIELDS as readonly string[]).includes(f))));
}

/** CAN-SPAM needs a valid postal address in commercial email. Same address the newsletter footer uses. */
export const OUTREACH_POSTAL_ADDRESS = 'ListWorx LLC · 2147 Springdale Lane, Suite F104 · Gallatin, TN 37066';

export const SIGN_OFF = 'Alex Deyo\nFounder and Owner, ListWorx';

export function outreachFooterText(unsubscribeUrl: string) {
  return `\n\n--\nYou're getting this because your business is listed publicly as a home service contractor in Middle Tennessee.\n${OUTREACH_POSTAL_ADDRESS}\nDon't want these emails? Unsubscribe: ${unsubscribeUrl}`;
}

/** Statuses in the Contractor Database that must never get a recruiting email. */
export const NEVER_EMAIL_STATUSES = ['applied', 'member', 'not_interested', 'do_not_contact'] as const;

/** Statuses a campaign may target. */
export const TARGETABLE_STATUSES = ['not_contacted', 'contacted', 'call_list', 'interested'] as const;

export const isEmail = (e: string | null | undefined) => !!e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e).trim());

/** The sheet's "Already Invited" column: anything filled in other than a plain no counts as invited. */
export function wasInvited(v: string | null | undefined) {
  const s = String(v || '').trim().toLowerCase();
  return !!s && !/^(no|n|false|0|-)$/.test(s);
}

export type EligibilityInput = {
  email?: string | null;
  handling_status?: string | null;
  contractor_profile_id?: string | null;
  contractor_application_id?: string | null;
  already_invited?: string | null;
};

/** Why a contact can't be in a campaign, or null when it can. */
export function ineligibleReason(
  c: EligibilityInput,
  opts: { suppressed: Set<string>; emailedBefore: Set<string>; skipInvited: boolean; skipEmailedBefore: boolean },
): string | null {
  const email = String(c.email || '').trim().toLowerCase();
  if (!isEmail(email)) return 'no valid email';
  if (opts.suppressed.has(email)) return 'unsubscribed';
  if ((NEVER_EMAIL_STATUSES as readonly string[]).includes(String(c.handling_status || ''))) return `marked ${c.handling_status}`;
  if (c.contractor_profile_id || c.contractor_application_id) return 'already a member or applicant';
  if (opts.skipInvited && wasInvited(c.already_invited)) return 'already invited';
  if (opts.skipEmailedBefore && opts.emailedBefore.has(email)) return 'emailed by an earlier campaign';
  return null;
}

/** Cap on outreach emails sent per Central-time day. Protects the listworx.co sending reputation and the Resend plan limit. */
export function dailyLimit(envValue: string | undefined) {
  const n = Number(envValue);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 100;
}

/** Start of today in Central time, as an ISO string, for counting today's sends. */
export function startOfCentralDay(now = new Date()) {
  const ymd = now.toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  // Central is UTC-6 (CST) or UTC-5 (CDT). Find the offset at noon that day.
  const noonUtc = new Date(`${ymd}T12:00:00Z`);
  const hourThere = Number(noonUtc.toLocaleString('en-US', { timeZone: 'America/Chicago', hour: '2-digit', hour12: false }));
  const offset = 12 - hourThere;
  return new Date(`${ymd}T00:00:00Z`).getTime() + offset * 3600_000;
}
