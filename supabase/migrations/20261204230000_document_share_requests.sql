-- ============================================================================
-- APPLIED 2026-12-04 to the Supabase test branch (security-compliance-test) with
-- owner approval, then to production on 2026-12-04 (owner: "send everything to live").
--
-- "Request proof of insurance" from a public contractor profile. Each request
-- gets a private, single-use link (7 days) emailed to the contractor. The link
-- opens a page where the contractor picks which of his on-file documents to
-- send; ListWorx emails them to the requester as attachments.
--
-- Only the SHA-256 hash of the link's token is stored, so the table alone can't
-- be used to open a link. Server routes (service role) are the only readers and
-- writers: RLS is on with no policies, and no grants to anon/authenticated.
-- Nothing here touches any existing table.
-- ============================================================================
begin;

create table if not exists public.document_share_requests (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  contractor_id uuid not null references public.contractor_profiles(id) on delete cascade,
  requester_name text not null,
  requester_email text not null,
  requester_phone text not null default '',
  message text not null default '',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  sent_at timestamptz,
  sent_document_ids uuid[] not null default '{}'
);

create index if not exists document_share_requests_contractor_idx
  on public.document_share_requests (contractor_id, created_at desc);

grant select, insert, update, delete on public.document_share_requests to service_role;
alter table public.document_share_requests enable row level security;

commit;
