-- Admin Assistant: AI usage rows can belong to an admin instead of a contractor.
begin;
alter table public.ai_usage_log alter column contractor_id drop not null;
alter table public.ai_usage_log add column if not exists admin_user_id uuid references public.users(id) on delete set null;
alter table public.ai_usage_log drop constraint if exists ai_usage_log_owner_check;
alter table public.ai_usage_log add constraint ai_usage_log_owner_check check (contractor_id is not null or admin_user_id is not null);
commit;
