/** Counts people, not saves, for the free investor calculators. Self-contained for tests. */
export const INVESTOR_GOAL = 10;
type Row = { user_id: string; tool: string; updated_at: string };
type User = { id: string; name: string | null; email: string | null; role: string | null };

export function summarizePropertyUsers(rows: Row[], users: User[]) {
  const byId = new Map(users.map((u) => [u.id, u]));
  const people = new Map<string, { id: string; name: string | null; email: string | null; role: string | null; rentals: number; flips: number; homeSales: number; last: string }>();
  for (const r of rows) {
    const u = byId.get(r.user_id);
    if (u?.role === 'ADMIN') continue; // Your own test saves don't count.
    const p = people.get(r.user_id) || { id: r.user_id, name: u?.name || null, email: u?.email || null, role: u?.role || null, rentals: 0, flips: 0, homeSales: 0, last: r.updated_at };
    if (r.tool === 'rental-property' || r.tool === 'deal-analyzer') p.rentals++;
    else if (r.tool === 'fix-and-flip' || r.tool === 'max-offer') p.flips++;
    else p.homeSales++;
    if (r.updated_at > p.last) p.last = r.updated_at;
    people.set(r.user_id, p);
  }
  const list = Array.from(people.values()).sort((a, b) => (a.last < b.last ? 1 : -1));
  return { goal: INVESTOR_GOAL, investors: list.filter((p) => p.rentals + p.flips > 0).length, people: list };
}
