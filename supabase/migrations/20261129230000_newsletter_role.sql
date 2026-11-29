-- Newsletter role tagging (Nov 29 2026, approved by Alexander).
-- Each subscriber says who they are, so each issue and welcome email can use
-- the right version and call to action. Existing subscribers stay untagged (null).
alter table public.newsletter_subscribers
  add column if not exists role text check (role in ('contractor', 'realtor', 'homeowner', 'property_manager')),
  add column if not exists welcome_sent_at timestamptz;
create index if not exists newsletter_subscribers_role on public.newsletter_subscribers (role) where active;
