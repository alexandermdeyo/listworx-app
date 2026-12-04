// Values match PARTNER_STATUS in lib/partner-status.ts (kept import-free so tests can load this file).
const APPROVED_STATUSES = new Set(['approved', 'active']);

// Snippets live on contractors' own websites, so they always point at production,
// never at whatever site (test or preview) the dashboard happens to be running on.
const PUBLIC_SITE = 'https://listworx.co';
// Same 240px IronClad Standards file the member badge kit email uses (BADGE_KIT_FILES.standards).
export const WEBSITE_BADGE_IMAGE_URL = `${PUBLIC_SITE}/brand/badge-kit/ironclad-standards-240.png`;
export const WEBSITE_BADGE_ALT = 'ListWorx IronClad Verified Contractor';

// Approved contractors only. "active" is an approved contractor who has also picked a
// membership, so it counts as approved too; every other status hides the badge.
export function canShowWebsiteBadge(partnerStatus?: string | null) {
  return APPROVED_STATUSES.has(String(partnerStatus || ''));
}

// The profile id never changes, so a badge pasted today keeps working even if the
// contractor's profile slug is edited later. /contractors/[id] accepts either.
export function buildWebsiteBadgeSnippet(contractorId: string) {
  const profileUrl = `${PUBLIC_SITE}/contractors/${encodeURIComponent(contractorId)}`;
  return `<a href="${profileUrl}" target="_blank" rel="noopener"><img src="${WEBSITE_BADGE_IMAGE_URL}" alt="${WEBSITE_BADGE_ALT}" width="120" style="height:auto;border:0;" /></a>`;
}
