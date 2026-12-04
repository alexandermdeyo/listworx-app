-- ============================================================================
-- APPLIED 2026-12-04 to the Supabase test branch (security-compliance-test) with
-- owner approval, then to production on 2026-12-04 (owner: "send everything to live").
--
-- Contractor onboarding state, one row per contractor. Built for the whole
-- onboarding project so it needs only one approval:
--   Step 1  setup checklist: the two items that can't be detected automatically
--           (trades/service area confirmed, website badge added)
--   Step 2  guided walkthrough finished or skipped
--   Step 3  which first-visit section explanations were seen (and when)
--   Step 4  when each onboarding email was sent (also guards against resends)
-- The rest of the checklist (profile fields, logo, documents) is computed live
-- from existing tables, so it can never drift out of date.
--
-- Contractors may READ their own row. All writes go through server routes
-- with the service role, so a contractor can't mark emails as sent or edit
-- another contractor's row. Admins read every row.
--
-- Nothing here touches contractor_profiles or any existing table.
-- ============================================================================
begin;

create table if not exists public.contractor_onboarding (
  contractor_id uuid primary key references public.contractor_profiles(id) on delete cascade,
  trades_confirmed_at timestamptz,
  badge_confirmed_at timestamptz,
  tour_status text check (tour_status in ('finished', 'skipped')),
  tour_status_at timestamptz,
  sections_seen jsonb not null default '{}'::jsonb,
  welcome_email_sent_at timestamptz,
  reminder_email_sent_at timestamptz,
  verified_email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- This project revokes default table grants (see the roles-lockdown migration),
-- so grant explicitly. Contractors only ever read; RLS limits them to their row.
grant select on public.contractor_onboarding to authenticated;
grant select, insert, update, delete on public.contractor_onboarding to service_role;

alter table public.contractor_onboarding enable row level security;

drop policy if exists "contractor_onboarding_owner_read" on public.contractor_onboarding;
create policy "contractor_onboarding_owner_read"
  on public.contractor_onboarding
  for select
  to authenticated
  using (
    contractor_id in (select id from public.contractor_profiles where user_id = (select auth.uid()))
    or (select public.is_admin())
  );

commit;
