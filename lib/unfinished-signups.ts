// Admin: contractor accounts that were created (login made) but never sent an
// application, so ListWorx can follow up. Kept import-free so tests can load it.

export type SignupUser = { id: string; role: string | null; name: string | null; email: string | null; phone: string | null; created_at: string };

export function findUnfinishedSignups(
  users: SignupUser[],
  applicationEmails: Array<string | null>,
  profileUserIds: Array<string | null>,
): SignupUser[] {
  const applied = new Set(applicationEmails.filter(Boolean).map((e) => String(e).trim().toLowerCase()));
  const withProfile = new Set(profileUserIds.filter(Boolean));
  return users
    .filter((u) => String(u.role || '').toUpperCase() === 'CONTRACTOR')
    .filter((u) => !withProfile.has(u.id))
    .filter((u) => !u.email || !applied.has(u.email.trim().toLowerCase()))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

const REQUESTER_ROLES = ['HOMEOWNER', 'REALTOR', 'PROPERTY_MANAGER'];

/** Homeowners, realtors and property managers who made an account but never sent a request (or, for realtors, made a listing). */
export function findIdleRequesters(
  users: SignupUser[],
  requestEmails: Array<string | null>,
  activeUserIds: Array<string | null>,
): SignupUser[] {
  const emails = new Set(requestEmails.filter(Boolean).map((e) => String(e).trim().toLowerCase()));
  const active = new Set(activeUserIds.filter(Boolean));
  return users
    .filter((u) => REQUESTER_ROLES.includes(String(u.role || '').toUpperCase()))
    .filter((u) => !active.has(u.id))
    .filter((u) => !u.email || !emails.has(u.email.trim().toLowerCase()))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
