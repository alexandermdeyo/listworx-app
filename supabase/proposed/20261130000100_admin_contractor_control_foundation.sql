-- ============================================================================
-- PROPOSED — Supabase TEST branch only until explicitly approved for
-- production. Foundation for the admin "full control of each contractor"
-- panel (/admin/crm/contractors/[id]).
--
-- Part 1 matches two storage policies the owner already approved and Claude
-- already added directly to PRODUCTION on 2026-11-30:
--   "Admins can upload contractor documents" (INSERT, contractor-documents)
--   "Admins can view contractor documents"   (SELECT, contractor-documents)
-- This migration file exists only so the repo's history matches what is
-- already live. Guarded with DROP POLICY IF EXISTS so it is a no-op if run
-- against a database that already has them (e.g. production, if this file
-- is ever applied there to close the gap).
--
-- Part 2 is new, additive-only, NOT yet applied anywhere: the
-- contractor_project_photos table + its own storage bucket, for admin- and
-- contractor-managed before/after project photos. Built with owner-folder-
-- or-admin storage ownership from day one (the pattern
-- 20261111000200_media_storage_ownership.sql proposes retrofitting onto the
-- older logos/contractor-work-photos buckets) rather than the looser
-- "any authenticated user" rule those two buckets still have in production.
--
-- Part 3 is new, additive-only, NOT yet applied anywhere: a
-- contractor-work-videos storage bucket so admin (and later, contractors)
-- can upload an actual video file instead of only pasting a URL. Same
-- owner-folder-or-admin ownership model as Part 2.
--
-- Nothing here touches contractor_profiles, subscriptions, contractor_documents
-- (table RLS already allows admin via the existing is_admin() FOR ALL policy),
-- contractor_work_photos, or contractor_work_videos.
-- ============================================================================
begin;

-- ---------------------------------------------------------------------------
-- Part 1 — contractor-documents storage: admin upload + a second, separately
-- named admin read policy, matching what is already live in production.
-- ---------------------------------------------------------------------------
drop policy if exists "Admins can upload contractor documents" on storage.objects;
create policy "Admins can upload contractor documents"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'contractor-documents' and (select public.is_admin()));

drop policy if exists "Admins can view contractor documents" on storage.objects;
create policy "Admins can view contractor documents"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'contractor-documents' and (select public.is_admin()));

-- Admins also need to replace/delete documents they uploaded on a
-- contractor's behalf (item 4 of the admin panel spec: replace, delete).
drop policy if exists "Admins can update contractor documents in storage" on storage.objects;
create policy "Admins can update contractor documents in storage"
  on storage.objects
  for update
  to authenticated
  using      (bucket_id = 'contractor-documents' and (select public.is_admin()))
  with check (bucket_id = 'contractor-documents' and (select public.is_admin()));

drop policy if exists "Admins can delete contractor documents in storage" on storage.objects;
create policy "Admins can delete contractor documents in storage"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'contractor-documents' and (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Part 2 — contractor_project_photos (before/after project photos)
-- ---------------------------------------------------------------------------
create table if not exists public.contractor_project_photos (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractor_profiles(id) on delete cascade,
  pair_id uuid not null default gen_random_uuid(),
  project_label text not null default '',
  stage text not null check (stage in ('before', 'after')),
  storage_path text not null default '',
  public_url text not null default '',
  caption text not null default '',
  display_order integer not null default 0,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists contractor_project_photos_contractor_idx
  on public.contractor_project_photos (contractor_id, display_order, created_at);
create index if not exists contractor_project_photos_pair_idx
  on public.contractor_project_photos (pair_id);

-- This project revokes the usual default table grants (see
-- test_env_match_production_table_grants / the roles-lockdown migration), so
-- a brand-new table gets none of them automatically -- without this, even the
-- service role is refused with "permission denied for table" before RLS is
-- ever evaluated. Confirmed missing here; granted explicitly to match
-- contractor_work_photos.
grant select, insert, update, delete on public.contractor_project_photos to anon, authenticated, service_role;

alter table public.contractor_project_photos enable row level security;

drop policy if exists "project_photos_public_read" on public.contractor_project_photos;
create policy "project_photos_public_read"
  on public.contractor_project_photos
  for select
  to anon, authenticated
  using (is_public = true or (select public.is_admin()));

drop policy if exists "project_photos_owner_write" on public.contractor_project_photos;
create policy "project_photos_owner_write"
  on public.contractor_project_photos
  for all
  to authenticated
  using (
    (select public.is_admin())
    or contractor_id in (select id from public.contractor_profiles where user_id = (select auth.uid()))
  )
  with check (
    (select public.is_admin())
    or contractor_id in (select id from public.contractor_profiles where user_id = (select auth.uid()))
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
select 'contractor-project-photos', 'contractor-project-photos', true, 10485760,
       array['image/jpeg', 'image/png', 'image/webp']
where not exists (select 1 from storage.buckets where id = 'contractor-project-photos');

drop policy if exists "project_photos_bucket_public_read" on storage.objects;
create policy "project_photos_bucket_public_read"
  on storage.objects
  for select
  using (bucket_id = 'contractor-project-photos');

drop policy if exists "project_photos_bucket_owner_insert" on storage.objects;
create policy "project_photos_bucket_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'contractor-project-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

drop policy if exists "project_photos_bucket_owner_update" on storage.objects;
create policy "project_photos_bucket_owner_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'contractor-project-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  )
  with check (
    bucket_id = 'contractor-project-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

drop policy if exists "project_photos_bucket_owner_delete" on storage.objects;
create policy "project_photos_bucket_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'contractor-project-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

-- ---------------------------------------------------------------------------
-- Part 3 — contractor-work-videos storage bucket (actual video files, in
-- addition to the existing URL-only contractor_work_videos.video_url path)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
select 'contractor-work-videos', 'contractor-work-videos', true, 209715200,
       array['video/mp4', 'video/quicktime', 'video/webm']
where not exists (select 1 from storage.buckets where id = 'contractor-work-videos');

drop policy if exists "work_videos_bucket_public_read" on storage.objects;
create policy "work_videos_bucket_public_read"
  on storage.objects
  for select
  using (bucket_id = 'contractor-work-videos');

drop policy if exists "work_videos_bucket_owner_insert" on storage.objects;
create policy "work_videos_bucket_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'contractor-work-videos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

drop policy if exists "work_videos_bucket_owner_update" on storage.objects;
create policy "work_videos_bucket_owner_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'contractor-work-videos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  )
  with check (
    bucket_id = 'contractor-work-videos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

drop policy if exists "work_videos_bucket_owner_delete" on storage.objects;
create policy "work_videos_bucket_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'contractor-work-videos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

-- contractor_work_videos needs a column to hold an uploaded file's own URL,
-- separate from the existing externally-hosted video_url (YouTube/Vimeo/etc).
alter table public.contractor_work_videos
  add column if not exists storage_path text;

commit;
