// A contractor application that was started but not submitted. Kept import-free
// so tests can load it. The browser and the server both clean drafts with this.

export const DRAFT_LAST_STEP = 6;

const TEXT_FIELDS = [
  'first_name', 'last_name', 'company_name', 'owner_name', 'phone', 'years_in_business', 'primary_county',
  'website', 'bio', 'license_number', 'license_expiration_date', 'insurance_expiration_date',
  'license_document_url', 'insurance_document_url', 'license_status', 'insurance_status',
  'google_review_url', 'yelp_url', 'bbb_url', 'facebook_url', 'instagram_url', 'selectedState',
] as const;
const LIST_FIELDS = ['selectedCounties', 'selectedTrades'] as const;
const CHECK_FIELDS = ['agreed_to_standards', 'agreed_to_communications', 'agreed_to_privacy_policy', 'volume_acknowledged'] as const;

const MAX_TEXT = 5000;
const MAX_LIST = 500;

export type ApplicationDraft = { form: Record<string, string | boolean | string[]>; step: number; savedAt: string };

/** Keeps only known application fields, at sane sizes. Returns null if it isn't a draft. */
export function cleanDraft(input: any, now: string = new Date().toISOString()): ApplicationDraft | null {
  if (!input || typeof input !== 'object' || !input.form || typeof input.form !== 'object') return null;
  const form: ApplicationDraft['form'] = {};
  for (const key of TEXT_FIELDS) {
    if (typeof input.form[key] === 'string') form[key] = input.form[key].slice(0, MAX_TEXT);
  }
  for (const key of LIST_FIELDS) {
    if (Array.isArray(input.form[key])) {
      form[key] = input.form[key].filter((v: unknown) => typeof v === 'string' && v.length <= 64).slice(0, MAX_LIST);
    }
  }
  for (const key of CHECK_FIELDS) {
    if (typeof input.form[key] === 'boolean') form[key] = input.form[key];
  }
  const step = Math.min(DRAFT_LAST_STEP, Math.max(1, Math.floor(Number(input.step)) || 1));
  const savedAt = typeof input.savedAt === 'string' && !Number.isNaN(Date.parse(input.savedAt)) ? input.savedAt : now;
  return { form, step, savedAt };
}

/** The copy on the device and the copy on the server can differ; the newest one wins. */
export function newestDraft(a: ApplicationDraft | null, b: ApplicationDraft | null): ApplicationDraft | null {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(a.savedAt) >= Date.parse(b.savedAt) ? a : b;
}
