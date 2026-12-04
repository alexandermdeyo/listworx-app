-- Adds a `group_name` taxonomy to categories (trades) so the contractor
-- application and homeowner request forms can present trades grouped by
-- type (Interior, Exterior, Systems & Mechanical, etc.) instead of one flat
-- alphabetical list, and adds 22 trades that were missing to cover the full
-- range from basic homes to luxury mansions, barndominiums, and cabins.
--
-- APPLIED 2026-12-01 directly to production (tvakopbahmhnijprsgkd). This is
-- additive/non-destructive (new nullable column + new rows), and local dev
-- already points at production (.env.local), so there is no separate test
-- branch in active use for this change.
-- Also APPLIED 2026-12-04 to the Supabase test branch (security-compliance-test)
-- to fix the empty trade list on the test site (test database only), using
-- insert ... where not exists for the new trades.

alter table public.categories add column if not exists group_name text;

-- Backfill group_name for all existing (pre-2026-12-01) categories.
update public.categories set group_name = 'Interior' where name in (
  'Blinds & Window Treatments', 'Cabinet Installation', 'Cabinet Refinishing',
  'Carpentry (Finish & Trim)', 'Countertop Installation',
  'Drywall Installation & Repair', 'Epoxy Floor Coating', 'Flooring Installation',
  'Handyman Services', 'Interior Painting', 'Lock & Rekey Services',
  'Tile Installation', 'Wallpaper Removal'
);

update public.categories set group_name = 'Exterior' where name in (
  'Asphalt / Driveway Repair', 'Chimney Repair', 'Deck & Patio Construction',
  'Exterior Painting', 'Garage Door Installation & Repair',
  'Gutter Installation & Cleaning', 'Masonry', 'Roofing',
  'Siding Installation & Repair', 'Window & Door Installation'
);

update public.categories set group_name = 'Systems & Mechanical' where name in (
  'Electrical', 'HVAC', 'Lighting Installation', 'Plumbing',
  'Smart Home Installation', 'Solar Installation'
);

update public.categories set group_name = 'Outdoor & Landscaping' where name in (
  'Fencing', 'Irrigation / Sprinkler Systems', 'Landscaping',
  'Lawn Care & Maintenance', 'Retaining Walls', 'Snow Removal',
  'Stump Grinding', 'Tree Removal'
);

update public.categories set group_name = 'Cleaning Services' where name in (
  'Commercial Cleaning', 'Move-In / Move-Out Cleaning',
  'Post-Construction Cleaning', 'Pressure Washing', 'Residential Cleaning',
  'Window Cleaning'
);

update public.categories set group_name = 'Construction & Structural' where name in (
  'Basement Waterproofing', 'Carpentry (Framing)', 'Concrete', 'Demolition',
  'Excavation / Grading', 'Foundation Repair', 'General Contractor',
  'Insulation', 'Structural Repair'
);

update public.categories set group_name = 'Property Systems & Remediation' where name in (
  'Fire & Water Restoration', 'Mold Remediation', 'Pest Control',
  'Radon Mitigation', 'Septic Services', 'Well Services'
);

update public.categories set group_name = 'Real Estate & Media Services' where name in (
  '3D Virtual Tours / Matterport', 'Aerial Drone Photography',
  'Appraisal Services', 'Floor Plan Creation', 'Home Inspection Services',
  'Home Staging', 'Real Estate Photography', 'Real Estate Videography',
  'Social Media Listing Videos', 'Virtual Staging'
);

update public.categories set group_name = 'Moving & Hauling' where name in (
  'Dumpster / Roll-Off Rental', 'Junk Removal', 'Moving Services',
  'Property Clean-Out'
);

-- New trades: basic-home gaps (driveway sealing, steam cleaning, pools,
-- appliances, ducts, closets, hardwood refinishing, hardscape) plus
-- luxury/mansion, barndominium, and cabin-specific trades.
insert into public.categories (name, group_name, is_active) values
  ('Driveway Sealing / Sealcoating', 'Exterior', true),
  ('Metal Roofing', 'Exterior', true),
  ('Outdoor Kitchen Construction', 'Exterior', true),
  ('Fireplace & Wood Stove Installation', 'Exterior', true),

  ('Appliance Installation & Repair', 'Interior', true),
  ('Custom Closets / Closet Organization', 'Interior', true),
  ('Hardwood Floor Refinishing', 'Interior', true),

  ('Air Duct Cleaning', 'Systems & Mechanical', true),
  ('Whole-Home Generator Installation', 'Systems & Mechanical', true),

  ('Pool Installation, Repair & Maintenance', 'Outdoor & Landscaping', true),
  ('Paver / Hardscape Installation', 'Outdoor & Landscaping', true),

  ('Carpet & Upholstery / Floor Steam Cleaning', 'Cleaning Services', true),

  ('Pole Barn / Post-Frame & Metal Building Construction', 'Construction & Structural', true),
  ('Log Home Construction & Restoration', 'Construction & Structural', true),

  ('Home Theater & Whole-House AV Installation', 'Specialty & Luxury', true),
  ('Wine Cellar Construction & Climate Control', 'Specialty & Luxury', true),
  ('Elevator Installation & Maintenance', 'Specialty & Luxury', true),
  ('Sauna, Steam Room & Spa Installation', 'Specialty & Luxury', true),
  ('Gate & Driveway Automation', 'Specialty & Luxury', true),
  ('Natural Stone & Marble Restoration/Polishing', 'Specialty & Luxury', true),
  ('Dock & Boat Lift Installation', 'Specialty & Luxury', true),

  ('Propane Tank Installation & Services', 'Property Systems & Remediation', true);
