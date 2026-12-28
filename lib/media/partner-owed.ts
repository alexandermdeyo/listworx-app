/** Adds up what is owed to the media partner. Holds no prices, so the admin page can use it. */
export type PayableOrder = { payment_status: string; fulfillment_status: string; partner_cost_cents?: number | null; partner_paid_on?: string | null };

/** due: work delivered (or canceled with an amount left on it). upcoming: booked, not delivered. */
export function partnerPayState(o: PayableOrder): 'none' | 'paid' | 'due' | 'upcoming' {
  if (o.payment_status === 'pending' || o.payment_status === 'expired') return 'none';
  if (o.partner_paid_on) return 'paid';
  if (!o.partner_cost_cents) return 'none';
  return ['delivered', 'completed', 'canceled'].includes(o.fulfillment_status) ? 'due' : 'upcoming';
}

export function partnerTotals(orders: PayableOrder[]) {
  const t = { due: 0, upcoming: 0, paid: 0 };
  for (const o of orders) {
    const s = partnerPayState(o);
    if (s !== 'none') t[s] += o.partner_cost_cents || 0;
  }
  return t;
}
