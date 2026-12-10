-- ROLLBACK for 20261210000000_admin_outreach.sql. Safe anywhere, but it deletes campaign history
-- and the unsubscribe list. Keep email_suppressions on production if anyone has unsubscribed.
begin;
drop table if exists public.outreach_messages;
drop table if exists public.outreach_campaigns;
drop table if exists public.email_suppressions;
commit;
