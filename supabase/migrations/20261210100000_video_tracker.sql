-- Video Tracker: Alex's video prompts in admin. Check them off, upload the video, log where each was posted.
-- Server-only: admin API routes use the service role. Videos live in the private content-videos bucket.
begin;

create table if not exists public.video_prompts (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  week integer,
  title text not null,
  audience text,
  hook text,
  point text,
  close_line text,
  caption text,
  status text not null default 'to_film',       -- to_film, filmed, posted, skipped
  filmed_at timestamptz,
  video_path text,                               -- path in the content-videos bucket
  video_name text,
  video_bytes bigint,
  posts jsonb not null default '[]'::jsonb,      -- [{platform, posted_at, url}]
  promotion_notes text,
  notes text,
  created_by text not null default 'admin',      -- admin, mia or seed
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists video_prompts_order_idx on public.video_prompts (position);

grant select, insert, update, delete on public.video_prompts to service_role;
alter table public.video_prompts enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content-videos', 'content-videos', false, 524288000, array['video/mp4', 'video/quicktime', 'video/x-m4v', 'video/webm'])
on conflict (id) do nothing;

-- The first month of prompts (Dec 2026), only if the table is empty.
insert into public.video_prompts (position, week, title, audience, hook, point, close_line, created_by)
select v.*, 'seed' from (values
  (1, 1, 'The house that didn''t sell on time', 'Everyone', 'I watched a home sale get held up because a contractor never showed up.', 'That''s the moment ListWorx started. Homeowners and realtors needed someone they could trust to actually show up, so I built a network of contractors I review myself.', 'Need a contractor? listworx.co/request.'),
  (2, 1, 'What "vetted" actually means', 'Homeowners', 'Every site says their contractors are vetted. Here''s what that means at ListWorx.', 'I review every application myself. Licensed if their trade requires it, checked against state records. At least a million in liability insurance. At least two years in business. They answer referrals within 24 hours.', 'Read the IronClad Standards at listworx.co/ironclad.'),
  (3, 1, 'Your info stays yours', 'Homeowners and realtors', 'When you ask ListWorx for a contractor, your phone doesn''t blow up.', 'You get three vetted local contractors and their info. They get one email saying ListWorx referred them. No name, no phone number, no address. You decide who to call.', 'Try it at listworx.co/request.'),
  (4, 2, 'No paying per lead', 'Contractors', 'Tired of paying for leads that go to five other guys?', 'Joining the ListWorx Network is free, and nobody pays per lead. Each request goes to no more than three contractors.', 'Apply at listworx.co/apply.'),
  (5, 2, 'Do you actually know your labor rate?', 'Contractors', 'Most contractors I talk to are charging less than it costs them to run the truck.', 'Your rate has to cover insurance, fuel, tools, slow weeks and paying yourself. We built a free Labor Rate Calculator so you can see your real number.', 'It''s free at listworx.co/tools/labor-rate.'),
  (6, 2, 'More than referrals', 'Contractors', 'ListWorx isn''t just another lead service.', 'Pick one and talk about it: the Toolbox of calculators and checklists, your own profile page that works as a website, or MIA, the assistant that helps you write posts and emails.', 'See what''s included at listworx.co/pricing.'),
  (7, 3, 'The contractor who almost cost you a closing', 'Realtors', 'Realtors, how many deals have you had stall over a repair?', 'When the inspection report comes back, you need someone who shows up this week. You can send your clients to ListWorx and they get three vetted local pros.', 'Realtors, start at listworx.co/realtors.'),
  (8, 3, 'Make yourself look good', 'Realtors', 'When you refer a contractor, your name is on the line.', 'Every ListWorx contractor agreed to the IronClad Standards and was reviewed before joining. That protects your reputation with your clients.', 'Learn more at listworx.co/realtors.'),
  (9, 3, 'Listing photos and drone', 'Realtors', 'Your listing photos are the first showing.', 'ListWorx Media Services does real estate and drone photography and short video. I''m an FAA-licensed drone pilot.', 'Book at listworx.co/media-services.'),
  (10, 4, 'Before you hire anyone', 'Homeowners', 'Five questions to ask any contractor before they set foot in your house.', 'Pick two or three from the free Hiring a Contractor checklist, like asking for proof of insurance or a written estimate.', 'Get the whole checklist at listworx.co/tools/hiring-a-contractor.'),
  (11, 4, 'Why faith is part of this', 'Everyone', 'I didn''t build ListWorx just to make money.', 'Talk about why you started it and how faith shapes the way you run it: honesty, doing what you say, treating people right.', 'Read more at listworx.co/faith-and-purpose.'),
  (12, 4, 'Free business checkup', 'Contractors', 'Want to know where your business is leaking money? Take five minutes.', 'The free Business Growth Scorecard asks a few questions and shows where your business is strong and where it needs work.', 'Take it at listworx.co/scorecard.')
) v(position, week, title, audience, hook, point, close_line)
where not exists (select 1 from public.video_prompts);

commit;
