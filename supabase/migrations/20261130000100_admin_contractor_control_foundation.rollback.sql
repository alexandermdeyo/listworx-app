-- ROLLBACK for 20261130000100_admin_contractor_control_foundation.sql.
--
-- Part 1's two policies ("Admins can upload contractor documents",
-- "Admins can view contractor documents") are already live in production
-- independent of this file -- do NOT drop those two on production via this
-- rollback; only run this on the test branch, or hand-edit this section out
-- before running against production. The two admin update/delete storage
-- policies this file added are safe to drop anywhere.
--
-- Parts 2 and 3 are purely additive and new -- full removal is safe anywhere
-- this migration was applied, as long as no real contractor data has been
-- written into contractor_project_photos or the two new buckets yet.
begin;

drop policy if exists "Admins can upload contractor documents" on storage.objects;
drop policy if exists "Admins can view contractor documents" on storage.objects;
drop policy if exists "Admins can update contractor documents in storage" on storage.objects;
drop policy if exists "Admins can delete contractor documents in storage" on storage.objects;

drop policy if exists "work_videos_bucket_public_read" on storage.objects;
drop policy if exists "work_videos_bucket_owner_insert" on storage.objects;
drop policy if exists "work_videos_bucket_owner_update" on storage.objects;
drop policy if exists "work_videos_bucket_owner_delete" on storage.objects;
delete from storage.objects where bucket_id = 'contractor-work-videos';
delete from storage.buckets where id = 'contractor-work-videos';

alter table if exists public.contractor_work_videos drop column if exists storage_path;

drop policy if exists "project_photos_bucket_public_read" on storage.objects;
drop policy if exists "project_photos_bucket_owner_insert" on storage.objects;
drop policy if exists "project_photos_bucket_owner_update" on storage.objects;
drop policy if exists "project_photos_bucket_owner_delete" on storage.objects;
delete from storage.objects where bucket_id = 'contractor-project-photos';
delete from storage.buckets where id = 'contractor-project-photos';

drop policy if exists "project_photos_public_read" on public.contractor_project_photos;
drop policy if exists "project_photos_owner_write" on public.contractor_project_photos;
drop table if exists public.contractor_project_photos;

commit;
