-- Admin outreach: prospects (call sheet), campaigns the admin approves as a batch,
-- the individual messages, and an unsubscribe list that is never emailed again.
-- Server-only tables: admin API routes use the service role; nothing is client-readable.
begin;

create table if not exists public.prospects (
  id uuid primary key default gen_random_uuid(),
  name text,
  company text,
  trade text,
  county text,
  city text,
  state text default 'TN',
  email text,
  phone text,
  website text,
  status text not null default 'new',        -- new, emailed, replied, signed_up, not_interested, do_not_contact
  last_contacted_at timestamptz,
  times_emailed integer not null default 0,
  notes text,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists prospects_email_key on public.prospects (lower(email)) where email is not null and email <> '';
create index if not exists prospects_status_idx on public.prospects (status);

create table if not exists public.outreach_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subject text not null,
  body_template text not null,
  status text not null default 'draft',      -- draft, approved, sending, done, cancelled
  created_by text not null default 'assistant',
  approved_by uuid references public.users(id),
  approved_at timestamptz,
  total integer not null default 0,
  sent integer not null default 0,
  failed integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.outreach_messages (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.outreach_campaigns(id) on delete cascade,
  prospect_id uuid references public.prospects(id) on delete set null,
  to_email text not null,
  to_name text,
  subject text not null,
  body_text text not null,
  status text not null default 'queued',     -- queued, sent, failed, skipped
  error text,
  resend_id text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists outreach_messages_queue_idx on public.outreach_messages (status, created_at);
create index if not exists outreach_messages_campaign_idx on public.outreach_messages (campaign_id);

create table if not exists public.email_suppressions (
  email text primary key,
  reason text not null default 'unsubscribed',
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.prospects, public.outreach_campaigns, public.outreach_messages, public.email_suppressions to service_role;
alter table public.prospects enable row level security;
alter table public.outreach_campaigns enable row level security;
alter table public.outreach_messages enable row level security;
alter table public.email_suppressions enable row level security;

commit;
