/**
 * What ListWorx pays Kevin Craig (Oakridge Visuals) for each package sold online.
 * SERVER ONLY: never import this into a page or component, because customers must
 * not see his cost. lib/media/catalog.ts holds the customer price, which is this
 * plus 20% (tested). Each order saves its own amount when it is booked, so a later
 * price change never rewrites what he is owed on an old order.
 */
export const PARTNER_COST_CENTS: Record<string, number> = {
  job_photos: 39500,
  before_and_after: 75000,
  job_reels: 67500,
  listing_essentials: 49500,
  editorial_photography: 79500,
};

export const partnerCostFor = (serviceCode: string): number | null => PARTNER_COST_CENTS[serviceCode] ?? null;

const MAX_CENTS = 2_500_000;

/** Reads the admin form. Money comes in as dollars, the date as YYYY-MM-DD. */
export function parsePartnerPay(body: any): { ok: true; patch: Record<string, unknown> } | { ok: false; error: string } {
  const raw = String(body?.amount ?? '').replace(/[$,\s]/g, '');
  const amount = raw === '' ? NaN : Number(raw);
  const cents = Math.round(amount * 100);
  if (!Number.isFinite(cents) || cents < 0 || cents > MAX_CENTS) return { ok: false, error: 'Enter what Kevin is owed, like 395. Use 0 if nothing.' };
  const paid = body?.paid === true;
  const on = String(body?.paid_on || '');
  const real = /^\d{4}-\d{2}-\d{2}$/.test(on) && !Number.isNaN(Date.parse(`${on}T00:00:00Z`)) && new Date(`${on}T00:00:00Z`).toISOString().slice(0, 10) === on;
  if (paid && !real) return { ok: false, error: 'Enter the date you paid Kevin.' };
  if (paid && cents === 0) return { ok: false, error: 'The amount is $0, so there is nothing to mark paid.' };
  return { ok: true, patch: { partner_cost_cents: cents, partner_paid_on: paid ? on : null, partner_paid_note: paid ? String(body?.note || '').trim().slice(0, 300) || null : null } };
}
