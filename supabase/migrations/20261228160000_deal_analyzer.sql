-- Deal Analyzer (Dec 27 2026): save it to a free account, and count listing reads per person.
-- Adds one empty column and widens two checks. No existing rows change.
alter table public.toolbox_saved_calculations drop constraint if exists toolbox_saved_calculations_tool_check;
alter table public.toolbox_saved_calculations add constraint toolbox_saved_calculations_tool_check
  check (tool in ('labor-rate', 'break-even', 'job-profitability', 'project-estimating', 'cleaning-estimator', 'rental-property', 'fix-and-flip', 'home-sale', 'max-offer', 'deal-analyzer'));
alter table public.ai_usage_log add column if not exists user_id uuid references public.users(id) on delete cascade;
alter table public.ai_usage_log drop constraint if exists ai_usage_log_owner_check;
alter table public.ai_usage_log add constraint ai_usage_log_owner_check check (contractor_id is not null or admin_user_id is not null or user_id is not null);
create index if not exists ai_usage_log_user_idx on public.ai_usage_log (user_id, feature, created_at desc);
