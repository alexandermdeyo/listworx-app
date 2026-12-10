-- Partners only show to contractors in the counties they serve (Dec 10 2026, owner request).
-- county_ids holds counties.id values as text. Empty means the partner serves everywhere,
-- so every existing partner keeps showing to every contractor until counties are picked.
alter table public.promo_partners add column if not exists county_ids text[] not null default '{}';
