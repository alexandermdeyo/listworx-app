-- AI assistant Phase 1, Step 1: the Playbook knowledge the assistant reads, and the
-- per-contractor AI usage log (every AI action, with token counts).
begin;

-- Contractor Business Playbook, stored section by section so new chapters can be
-- added as they are finished, without a code deploy. Server-only: contractors never
-- read this table directly; the assistant route reads it with the service role.
create table if not exists public.playbook_sections (
  id uuid primary key default gen_random_uuid(),
  chapter integer not null,
  section text not null default '',
  title text not null,
  body text not null,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists playbook_sections_order_idx on public.playbook_sections (chapter, sort);
grant select, insert, update, delete on public.playbook_sections to service_role;
alter table public.playbook_sections enable row level security;

-- One row per AI action. Written only by the server; a contractor may read his own rows
-- (his usage count), and admins may read all.
create table if not exists public.ai_usage_log (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractor_profiles(id) on delete cascade,
  feature text not null,
  model text,
  input_tokens integer,
  output_tokens integer,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_log_contractor_idx on public.ai_usage_log (contractor_id, created_at desc);
grant select on public.ai_usage_log to authenticated;
grant select, insert, update, delete on public.ai_usage_log to service_role;
alter table public.ai_usage_log enable row level security;

drop policy if exists "ai_usage_log_owner_read" on public.ai_usage_log;
create policy "ai_usage_log_owner_read"
  on public.ai_usage_log
  for select
  to authenticated
  using (
    contractor_id in (select id from public.contractor_profiles where user_id = (select auth.uid()))
    or (select public.is_admin())
  );

commit;
