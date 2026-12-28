-- What ListWorx owes the media partner on each media order (Dec 27 2026).
-- Adds three empty columns. No existing rows or permissions change.
alter table public.media_orders
  add column if not exists partner_cost_cents integer check (partner_cost_cents is null or partner_cost_cents >= 0),
  add column if not exists partner_paid_on date,
  add column if not exists partner_paid_note text;
