-- ============================================================================
-- PROPOSED MIGRATION: requires owner approval before it runs anywhere.
-- Stores Contractor Business Growth Scorecard submissions (/scorecard) for
-- follow-up. Additive only: one new table. Written only by the server
-- (service role); no public read or write.
-- ============================================================================
begin;

create table if not exists public.scorecard_submissions (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  name              text not null,
  business_name     text not null,
  email             text not null,
  phone             text,
  trade             text,
  county            text,
  readiness         text,
  answers           jsonb not null,
  score_pct         integer not null check (score_pct between 0 and 100),
  tier              text not null,
  area_scores       jsonb not null,
  newsletter_opt_in boolean not null default false,
  status            text not null default 'new' check (status in ('new', 'contacted', 'applied', 'archived'))
);

create index if not exists scorecard_submissions_created_at_idx on public.scorecard_submissions (created_at desc);
create index if not exists scorecard_submissions_email_idx on public.scorecard_submissions (lower(email));

alter table public.scorecard_submissions enable row level security;
-- No policies: only the service role (server) can read or write.

commit;
