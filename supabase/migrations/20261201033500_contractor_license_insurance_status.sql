-- Contractor answers on the application: do they have a license / insurance,
-- and are they uploading it now or later. Nullable so existing rows are untouched.
alter table public.contractor_profiles
  add column if not exists license_status text
    check (license_status in ('uploaded', 'later', 'not_required')),
  add column if not exists insurance_status text
    check (insurance_status in ('uploaded', 'later', 'none'));
