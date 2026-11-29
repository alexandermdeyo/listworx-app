-- Partner program (Nov 29 2026, approved by owner).
-- Adds partner details, click counts, partner logins and partner edit
-- requests. Existing promo_partners rows and policies are unchanged.

-- 1. Public partner details (promo_partners is publicly readable when visible,
--    so only public-safe fields go here).
alter table public.promo_partners
  add column if not exists description text,
  add column if not exists category text,
  add column if not exists member_perk text,
  add column if not exists trades text[] not null default '{}',
  add column if not exists starts_at timestamptz,
  add column if not exists ends_at timestamptz;

alter table public.promo_partners drop constraint if exists promo_partners_partner_type_check;
alter table public.promo_partners add constraint promo_partners_partner_type_check
  check (partner_type = any (array['supplier', 'brokerage', 'media', 'other']));

-- Private partner details (discount code for members, contact). Server only.
create table if not exists public.promo_partner_private (
  partner_id uuid primary key references public.promo_partners(id) on delete cascade,
  perk_code text,
  contact_name text,
  contact_email text,
  updated_at timestamptz not null default now()
);
alter table public.promo_partner_private enable row level security;

-- 2. Click counts. Written by the server only; one row per click.
create table if not exists public.promo_partner_clicks (
  id bigint generated always as identity primary key,
  partner_id uuid not null references public.promo_partners(id) on delete cascade,
  placement text not null check (placement in ('home', 'contractors', 'partner_page', 'dashboard', 'other')),
  contractor_id uuid references public.contractor_profiles(id) on delete set null,
  clicked_at timestamptz not null default now()
);
create index if not exists promo_partner_clicks_partner_time on public.promo_partner_clicks (partner_id, clicked_at desc);
alter table public.promo_partner_clicks enable row level security;

-- 3. Partner logins: which user accounts manage which partner.
create table if not exists public.promo_partner_users (
  user_id uuid not null references auth.users(id) on delete cascade,
  partner_id uuid not null references public.promo_partners(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, partner_id)
);
alter table public.promo_partner_users enable row level security;

-- 4. Changes a partner submits from their dashboard, waiting for admin approval.
create table if not exists public.promo_partner_edits (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.promo_partners(id) on delete cascade,
  submitted_by uuid references auth.users(id) on delete set null,
  changes jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists promo_partner_edits_pending on public.promo_partner_edits (status, created_at desc);
alter table public.promo_partner_edits enable row level security;
-- No policies on the four new tables: only the server (service role) reads or writes them.

-- 5. PARTNER login type, so partners land on their own dashboard.
alter type public.user_role add value if not exists 'PARTNER';
