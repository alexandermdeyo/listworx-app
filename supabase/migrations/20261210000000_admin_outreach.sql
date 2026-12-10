-- Admin outreach: email campaigns to contractors in the Contractor Database (contractor_contacts).
-- A campaign is a draft until Alex approves it as a batch; only then are its messages queued and sent.
-- Anyone who unsubscribes goes on email_suppressions and is never emailed by outreach again.
-- Server-only tables: admin API routes use the service role; nothing is client-readable.
begin;

create table if not exists public.outreach_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subject text not null,
  body_template text not null,
  status text not null default 'draft',      -- draft, sending, done, cancelled
  created_by text not null default 'admin',  -- admin or mia
  filters jsonb not null default '{}'::jsonb,
  approved_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists outreach_campaigns_status_idx on public.outreach_campaigns (status, created_at desc);

create table if not exists public.outreach_messages (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.outreach_campaigns(id) on delete cascade,
  contact_id uuid references public.contractor_contacts(id) on delete set null,
  to_email text not null,
  to_name text,
  company text,
  status text not null default 'draft',      -- draft, queued, sending, sent, failed, skipped
  error text,
  resend_id text,
  unsubscribe_token uuid not null default gen_random_uuid(),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists outreach_messages_one_per_campaign on public.outreach_messages (campaign_id, lower(to_email));
create unique index if not exists outreach_messages_unsub_token on public.outreach_messages (unsubscribe_token);
create index if not exists outreach_messages_queue_idx on public.outreach_messages (campaign_id, status);
create index if not exists outreach_messages_sent_idx on public.outreach_messages (sent_at) where status = 'sent';
create index if not exists outreach_messages_contact_idx on public.outreach_messages (contact_id);

create table if not exists public.email_suppressions (
  email text primary key,                     -- always stored lowercase
  reason text not null default 'unsubscribed',
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.outreach_campaigns, public.outreach_messages, public.email_suppressions to service_role;
alter table public.outreach_campaigns enable row level security;
alter table public.outreach_messages enable row level security;
alter table public.email_suppressions enable row level security;

commit;
