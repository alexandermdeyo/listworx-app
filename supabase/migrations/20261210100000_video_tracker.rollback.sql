-- ROLLBACK for 20261210100000_video_tracker.sql. Deletes the prompts and their post log.
-- Empty the content-videos bucket in the Supabase dashboard first if any videos were uploaded.
begin;
drop table if exists public.video_prompts;
delete from storage.buckets where id = 'content-videos' and not exists (select 1 from storage.objects where bucket_id = 'content-videos');
commit;
