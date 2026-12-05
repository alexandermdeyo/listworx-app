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
