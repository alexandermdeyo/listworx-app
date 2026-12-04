-- ============================================================================
-- APPLIED 2026-12-04 to the Supabase test branch, then production, with owner
-- approval ("I okay the database build").
--
-- Public contractor profile redesign:
--   banner_url   the contractor's own header photo on his public profile
--   allow_texts  he opted in to a "Text us" button on his profile (off by default)
--   text_phone   cell number for texts, when his main phone can't take texts
-- Contractors may edit these on their own profile (guard_contractor_profile
-- only protects billing/status fields). Nothing existing changes.
-- ============================================================================
alter table public.contractor_profiles
  add column if not exists banner_url text,
  add column if not exists allow_texts boolean not null default false,
  add column if not exists text_phone text;
