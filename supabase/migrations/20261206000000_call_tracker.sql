-- Call tracker and contractor contact database (admin only, server-side access).
begin;

-- Every row of the Nashville contractor sheet, kept exactly as written.
create table if not exists public.contractor_contacts (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  trade text,
  contact_person text,
  role text,
  email text,
  phone text,
  street_address text,
  city text,
  state text,
  zip text,
  website text,
  instagram text,
  facebook text,
  already_invited text,
  source text,
  notes text,
  contractor_profile_id uuid references public.contractor_profiles(id) on delete set null,
  contractor_application_id uuid references public.contractor_applications(id) on delete set null,
  -- How Alex is handling this prospect (separate from the sheet's own Notes).
  handling_status text not null default 'not_contacted',  -- not_contacted, contacted, call_list, interested, applied, member, not_interested, do_not_contact
  handling_notes text,
  last_touch_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Not unique: the sheet lists one company at two locations (Steem Master Carpet Cleaner, Murfreesboro and Clarksville).
create index if not exists contractor_contacts_business_name_idx on public.contractor_contacts (business_name);
create index if not exists contractor_contacts_status_idx on public.contractor_contacts (handling_status);
create index if not exists contractor_contacts_trade_idx on public.contractor_contacts (trade);
create index if not exists contractor_contacts_city_idx on public.contractor_contacts (city);

create table if not exists public.call_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.call_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.call_lists(id) on delete cascade,
  contact_id uuid references public.contractor_contacts(id) on delete set null,
  section text not null default 'Calls',
  position integer not null default 0,
  company text not null,
  contact_person text,
  town text,
  trade text,
  phone text,
  background text,
  outcome text,                 -- applied, thinking, call_back, no_answer, not_interested
  callback_date date,
  note text,
  outcome_at timestamptz,
  application_id uuid references public.contractor_applications(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists call_list_items_list_idx on public.call_list_items (list_id, section, position);

-- Every outcome logged, with the result of the email to Alex.
create table if not exists public.call_outcome_log (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.call_list_items(id) on delete cascade,
  outcome text not null,
  callback_date date,
  note text,
  notify_status text not null default 'pending',   -- pending, sent, failed
  notify_error text,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists call_outcome_log_item_idx on public.call_outcome_log (item_id, created_at desc);

create table if not exists public.admin_reminders (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.call_list_items(id) on delete cascade,
  due_date date not null,
  title text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists admin_reminders_due_idx on public.admin_reminders (done, due_date);

-- Branded follow-up emails sent from a call card.
create table if not exists public.contact_emails (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references public.contractor_contacts(id) on delete set null,
  item_id uuid references public.call_list_items(id) on delete set null,
  to_email text not null,
  subject text not null,
  body_text text not null,
  resend_id text,
  sent_at timestamptz not null default now()
);
create index if not exists contact_emails_contact_idx on public.contact_emails (contact_id, sent_at desc);

grant select, insert, update, delete on public.contractor_contacts, public.call_lists, public.call_list_items, public.call_outcome_log, public.admin_reminders, public.contact_emails to service_role;
alter table public.contractor_contacts enable row level security;
alter table public.call_lists enable row level security;
alter table public.call_list_items enable row level security;
alter table public.call_outcome_log enable row level security;
alter table public.admin_reminders enable row level security;
alter table public.contact_emails enable row level security;

commit;
