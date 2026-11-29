-- Admin-granted memberships (Nov 29 2026).
-- Lets an administrator give a contractor a plan from the CRM (comp, manual
-- activation, testing). Paid tiers normally count only with a Stripe
-- subscription; a row with admin_granted = true counts too, until
-- current_period_end if one is set. Existing rows are unchanged (false).
alter table public.subscriptions
  add column if not exists admin_granted boolean not null default false,
  add column if not exists admin_note text;

comment on column public.subscriptions.admin_granted is
  'True when an administrator assigned this plan in the CRM instead of Stripe billing.';
comment on column public.subscriptions.admin_note is
  'Why the administrator assigned or changed this plan.';
