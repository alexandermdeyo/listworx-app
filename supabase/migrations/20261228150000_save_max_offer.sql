-- Lets a free account save the Maximum Offer calculator (Dec 27 2026).
-- Only widens the list of tools a saved calculation may belong to. No rows change.
alter table public.toolbox_saved_calculations drop constraint if exists toolbox_saved_calculations_tool_check;
alter table public.toolbox_saved_calculations add constraint toolbox_saved_calculations_tool_check
  check (tool in ('labor-rate', 'break-even', 'job-profitability', 'project-estimating', 'cleaning-estimator', 'rental-property', 'fix-and-flip', 'home-sale', 'max-offer'));
