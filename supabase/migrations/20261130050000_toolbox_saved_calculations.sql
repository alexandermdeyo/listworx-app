-- Toolbox saved calculations (Nov 29 2026, owner asked to build it right away).
-- Signed-in users save and reopen calculator inputs. Server-only access.
create table if not exists public.toolbox_saved_calculations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool text not null check (tool in ('labor-rate', 'break-even', 'job-profitability', 'project-estimating', 'cleaning-estimator')),
  name text not null check (char_length(name) between 1 and 80),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists toolbox_saved_user_tool on public.toolbox_saved_calculations (user_id, tool, updated_at desc);
alter table public.toolbox_saved_calculations enable row level security;
