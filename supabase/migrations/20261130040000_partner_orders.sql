-- Partner checkout (Nov 29 2026, owner asked to build it right away).
-- One row per Partner Package checkout. Written by the server only.
create table if not exists public.partner_orders (
  id uuid primary key default gen_random_uuid(),
  plan text not null check (plan in ('founding_annual', 'standard_annual', 'monthly')),
  amount_cents integer not null check (amount_cents > 0),
  company_name text not null,
  contact_name text not null,
  contact_email text not null,
  phone text,
  website text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'canceled', 'expired')),
  stripe_checkout_session_id text unique,
  stripe_subscription_id text unique,
  stripe_customer_id text,
  partner_id uuid references public.promo_partners(id) on delete set null,
  admin_notified_at timestamptz,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  canceled_at timestamptz
);
create index if not exists partner_orders_status on public.partner_orders (status, created_at desc);
alter table public.partner_orders enable row level security;
-- No policies: only the server (service role) reads or writes partner orders.
