// "Finish setting up your profile" checklist. One source of truth for the
// contractor dashboard, the admin view, and the 7-day reminder email.
// Kept import-free so tests can load it directly.

export type ChecklistItemId = 'profile-info' | 'logo' | 'license' | 'insurance' | 'trades-confirmed' | 'badge';

export type ChecklistTarget = { tab: 'profile'; anchor: string };

export type ChecklistItem = {
  id: ChecklistItemId;
  label: string;
  complete: boolean;
  /** Not available yet (website badge before approval). Not counted in the percent. */
  locked: boolean;
  lockedReason?: string;
  /** For profile-info: which fields are still empty. */
  missing: string[];
  target: ChecklistTarget;
};

export type ChecklistInput = {
  profile: {
    company_name?: string | null;
    phone?: string | null;
    bio?: string | null;
    business_description?: string | null;
    logo_url?: string | null;
    partner_status?: string | null;
    license_status?: string | null;
    license_document_url?: string | null;
    insurance_document_url?: string | null;
  };
  tradesCount: number;
  countiesCount: number;
  documents: Array<{ document_type?: string | null; status?: string | null; expiration_date?: string | null }>;
  onboarding?: { trades_confirmed_at?: string | null; badge_confirmed_at?: string | null } | null;
  today?: Date;
};

// Where each item is done. Anchors are element ids on the dashboard's My Profile tab.
export const CHECKLIST_TARGETS: Record<ChecklistItemId, ChecklistTarget> = {
  'profile-info': { tab: 'profile', anchor: 'company-information' },
  logo: { tab: 'profile', anchor: 'company-logo' },
  license: { tab: 'profile', anchor: 'compliance-documents' },
  insurance: { tab: 'profile', anchor: 'compliance-documents' },
  'trades-confirmed': { tab: 'profile', anchor: 'trades-service-areas' },
  badge: { tab: 'profile', anchor: 'website-badge' },
};

const APPROVED = new Set(['approved', 'active']);

function filled(value: unknown) {
  return String(value ?? '').trim() !== '';
}

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** An uploaded document counts while it is pending or approved and not past its expiration day. */
function hasDocument(input: ChecklistInput, type: 'license' | 'insurance') {
  const today = dateKey(input.today || new Date());
  const uploaded = input.documents.some((d) => {
    const status = String(d.status || '').toLowerCase();
    return (
      String(d.document_type || '').toLowerCase().includes(type) &&
      (status === 'pending' || status === 'approved') &&
      (!d.expiration_date || String(d.expiration_date).slice(0, 10) >= today)
    );
  });
  if (uploaded) return true;
  // Older applications stored the file link on the profile itself.
  const legacyUrl = type === 'license' ? input.profile.license_document_url : input.profile.insurance_document_url;
  return filled(legacyUrl);
}

export function buildChecklist(input: ChecklistInput) {
  const p = input.profile;
  const missingInfo: string[] = [];
  if (!filled(p.company_name)) missingInfo.push('Business name');
  if (input.tradesCount < 1) missingInfo.push('Trades');
  if (input.countiesCount < 1) missingInfo.push('Service area');
  if (!filled(p.phone)) missingInfo.push('Phone');
  if (!filled(p.bio) && !filled(p.business_description)) missingInfo.push('About your business');

  const licenseNotRequired = p.license_status === 'not_required';
  const approved = APPROVED.has(String(p.partner_status || ''));

  const items: ChecklistItem[] = [
    { id: 'profile-info', label: 'Complete your profile information', complete: missingInfo.length === 0, locked: false, missing: missingInfo, target: CHECKLIST_TARGETS['profile-info'] },
    { id: 'logo', label: 'Upload your logo', complete: filled(p.logo_url), locked: false, missing: [], target: CHECKLIST_TARGETS.logo },
    {
      id: 'license',
      label: licenseNotRequired ? 'License (not required for your trade)' : 'Upload your license',
      complete: licenseNotRequired || hasDocument(input, 'license'),
      locked: false,
      missing: [],
      target: CHECKLIST_TARGETS.license,
    },
    { id: 'insurance', label: 'Upload your insurance', complete: hasDocument(input, 'insurance'), locked: false, missing: [], target: CHECKLIST_TARGETS.insurance },
    { id: 'trades-confirmed', label: 'Confirm your trades and service area', complete: Boolean(input.onboarding?.trades_confirmed_at), locked: false, missing: [], target: CHECKLIST_TARGETS['trades-confirmed'] },
    {
      id: 'badge',
      label: 'Add the website badge to your website',
      complete: approved && Boolean(input.onboarding?.badge_confirmed_at),
      locked: !approved,
      lockedReason: approved ? undefined : 'Available once ListWorx approves your account',
      missing: [],
      target: CHECKLIST_TARGETS.badge,
    },
  ];

  const counted = items.filter((i) => !i.locked);
  const done = counted.filter((i) => i.complete).length;
  const percent = counted.length ? Math.round((done / counted.length) * 100) : 100;
  // "Complete" means every item, including the badge, so the checklist stays up
  // (badge item locked) until the contractor is approved and has added it.
  const allComplete = items.every((i) => i.complete);
  const missingItems = items.filter((i) => !i.complete);

  return { items, percent, allComplete, missingItems };
}

/**
 * Lines for the 7-day setup reminder email: only his own missing items, never
 * locked ones (the website badge before approval). Profile info names the
 * specific empty fields.
 */
export function reminderLines(checklist: { items: ChecklistItem[] }): string[] {
  return checklist.items
    .filter((i) => !i.complete && !i.locked)
    .map((i) => (i.id === 'profile-info' && i.missing.length ? `${i.label} (still needed: ${i.missing.join(', ')})` : i.label));
}

/** Admin view of one contractor's onboarding (Step 5). */
export type AdminOnboardingSummary = {
  percent: number;
  allComplete: boolean;
  missing: string[];
  tour: { status: 'finished' | 'skipped' | null; at: string | null };
  emails: { welcome: string | null; reminder: string | null; verified: string | null };
};
