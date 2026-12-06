-- JobConnect256 Migration 008: Relational Employment Sectors, Subcategories & Job Titles
-- Run this eighth in the Supabase SQL Editor (depends on 001–007).
-- Non-destructive: preserves all existing jobs, companies, profiles, alerts, and applications.

-- 1. Core Relational Taxonomy Tables
create table if not exists public.sectors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 2 and 120),
  slug text not null unique check (char_length(trim(slug)) between 2 and 140),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sectors_active_order
  on public.sectors (is_active, sort_order, name);

drop trigger if exists trg_sectors_updated_at on public.sectors;
create trigger trg_sectors_updated_at
  before update on public.sectors
  for each row execute function public.set_updated_at();

create table if not exists public.subcategories (
  id uuid primary key default gen_random_uuid(),
  sector_id uuid not null references public.sectors(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 120),
  slug text not null check (char_length(trim(slug)) between 2 and 140),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subcategories_unique_name_per_sector unique (sector_id, name),
  constraint subcategories_unique_slug_per_sector unique (sector_id, slug)
);

create index if not exists idx_subcategories_sector_order
  on public.subcategories (sector_id, is_active, sort_order, name);

drop trigger if exists trg_subcategories_updated_at on public.subcategories;
create trigger trg_subcategories_updated_at
  before update on public.subcategories
  for each row execute function public.set_updated_at();

create table if not exists public.job_titles (
  id uuid primary key default gen_random_uuid(),
  subcategory_id uuid not null references public.subcategories(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 140),
  slug text not null check (char_length(trim(slug)) between 2 and 160),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint job_titles_unique_per_subcategory unique (subcategory_id, title),
  constraint job_titles_unique_slug_per_subcategory unique (subcategory_id, slug)
);

create index if not exists idx_job_titles_subcategory_order
  on public.job_titles (subcategory_id, is_active, sort_order, title);

drop trigger if exists trg_job_titles_updated_at on public.job_titles;
create trigger trg_job_titles_updated_at
  before update on public.job_titles
  for each row execute function public.set_updated_at();

-- 2. Extend public.jobs, public.companies, and public.job_alerts non-destructively
alter table public.jobs
  add column if not exists sector_id uuid references public.sectors(id) on delete set null,
  add column if not exists subcategory_id uuid references public.subcategories(id) on delete set null,
  add column if not exists job_title_id uuid references public.job_titles(id) on delete set null,
  add column if not exists subcategory_name text not null default '',
  add column if not exists is_custom_title boolean not null default false;

create index if not exists idx_jobs_sector_status
  on public.jobs (sector_id, approval_status);
create index if not exists idx_jobs_subcategory_status
  on public.jobs (subcategory_id, approval_status);
create index if not exists idx_jobs_job_title
  on public.jobs (job_title_id);

alter table public.companies
  add column if not exists sector_id uuid references public.sectors(id) on delete set null;

create index if not exists idx_companies_sector
  on public.companies (sector_id);

alter table public.job_alerts
  add column if not exists sector_id uuid references public.sectors(id) on delete set null,
  add column if not exists subcategory_id uuid references public.subcategories(id) on delete set null;

-- 3. Row-Level Security (RLS) Policies for Taxonomy Tables
alter table public.sectors enable row level security;
alter table public.subcategories enable row level security;
alter table public.job_titles enable row level security;

drop policy if exists "Public reads active sectors or admin reads all" on public.sectors;
create policy "Public reads active sectors or admin reads all"
  on public.sectors for select
  to anon, authenticated
  using (is_active = true or public.is_jobconnect_admin());

drop policy if exists "Admins manage sectors" on public.sectors;
create policy "Admins manage sectors"
  on public.sectors for all
  to authenticated
  using (public.is_jobconnect_admin())
  with check (public.is_jobconnect_admin());

drop policy if exists "Public reads active subcategories or admin reads all" on public.subcategories;
create policy "Public reads active subcategories or admin reads all"
  on public.subcategories for select
  to anon, authenticated
  using (is_active = true or public.is_jobconnect_admin());

drop policy if exists "Admins manage subcategories" on public.subcategories;
create policy "Admins manage subcategories"
  on public.subcategories for all
  to authenticated
  using (public.is_jobconnect_admin())
  with check (public.is_jobconnect_admin());

drop policy if exists "Public reads active job titles or admin reads all" on public.job_titles;
create policy "Public reads active job titles or admin reads all"
  on public.job_titles for select
  to anon, authenticated
  using (is_active = true or public.is_jobconnect_admin());

drop policy if exists "Admins manage job titles" on public.job_titles;
create policy "Admins manage job titles"
  on public.job_titles for all
  to authenticated
  using (public.is_jobconnect_admin())
  with check (public.is_jobconnect_admin());

-- 4. Dynamic Sector Job Counts View
create or replace view public.sector_job_counts as
select
  s.id as sector_id,
  s.name as sector_name,
  count(j.id)::integer as approved_jobs_count
from public.sectors s
left join public.jobs j
  on j.approval_status = 'approved'
 and (j.sector_id = s.id or (j.sector_id is null and lower(trim(j.category)) = lower(trim(s.name))))
where s.is_active = true
group by s.id, s.name, s.sort_order
order by s.sort_order, s.name;

grant select on public.sector_job_counts to anon, authenticated;

-- 5. Seed All 20 Employment Sectors, 177 Subcategories, and Relevant Job Titles
create or replace function public._seed_taxonomy_entry(
  p_sector_order integer,
  p_sector_name text,
  p_subcat_order integer,
  p_subcat_name text,
  p_titles text[]
)
returns void
language plpgsql
as $$
declare
  v_sector_id uuid;
  v_subcat_id uuid;
  v_sector_slug text;
  v_subcat_slug text;
  v_title text;
  v_title_slug text;
  v_idx integer := 1;
begin
  v_sector_slug := trim(both '-' from regexp_replace(lower(p_sector_name), '[^a-z0-9]+', '-', 'g'));
  insert into public.sectors (name, slug, sort_order, is_active)
  values (p_sector_name, v_sector_slug, p_sector_order, true)
  on conflict (name) do update
    set sort_order = excluded.sort_order
  returning id into v_sector_id;

  v_subcat_slug := trim(both '-' from regexp_replace(lower(p_subcat_name), '[^a-z0-9]+', '-', 'g'));
  insert into public.subcategories (sector_id, name, slug, sort_order, is_active)
  values (v_sector_id, p_subcat_name, v_subcat_slug, p_subcat_order, true)
  on conflict (sector_id, name) do update
    set sort_order = excluded.sort_order
  returning id into v_subcat_id;

  foreach v_title in array p_titles loop
    v_title_slug := trim(both '-' from regexp_replace(lower(v_title), '[^a-z0-9]+', '-', 'g'));
    insert into public.job_titles (subcategory_id, title, slug, sort_order, is_active)
    values (v_subcat_id, v_title, v_title_slug, v_idx, true)
    on conflict (subcategory_id, title) do update
      set sort_order = excluded.sort_order;
    v_idx := v_idx + 1;
  end loop;
end;
$$;

do $$
begin
  -- 1. Healthcare & Medicine
  perform public._seed_taxonomy_entry(1, 'Healthcare & Medicine', 1, 'General Medicine', array['Medical Officer', 'General Practitioner', 'Clinical Officer', 'Physician', 'Resident Medical Officer']);
  perform public._seed_taxonomy_entry(1, 'Healthcare & Medicine', 2, 'Nursing & Midwifery', array['Registered Nurse', 'Enrolled Nurse', 'Registered Midwife', 'Theatre Nurse', 'Pediatric Nurse']);
  perform public._seed_taxonomy_entry(1, 'Healthcare & Medicine', 3, 'Pharmacy', array['Pharmacist', 'Pharmacy Technician', 'Clinical Pharmacist', 'Dispensary Assistant', 'Pharmaceutical Sales Representative']);
  perform public._seed_taxonomy_entry(1, 'Healthcare & Medicine', 4, 'Dentistry', array['Dental Surgeon', 'Dentist', 'Dental Assistant', 'Dental Hygienist', 'Orthodontic Technician']);
  perform public._seed_taxonomy_entry(1, 'Healthcare & Medicine', 5, 'Laboratory & Diagnostics', array['Medical Laboratory Technologist', 'Laboratory Technician', 'Phlebotomist', 'Radiographer', 'Sonographer']);
  perform public._seed_taxonomy_entry(1, 'Healthcare & Medicine', 6, 'Mental Health', array['Clinical Psychologist', 'Psychiatric Clinical Officer', 'Mental Health Counselor', 'Psychiatrist', 'Behavioral Therapist']);
  perform public._seed_taxonomy_entry(1, 'Healthcare & Medicine', 7, 'Community Health', array['Community Health Worker', 'Public Health Officer', 'Health Educator', 'Epidemiologist', 'Immunization Coordinator']);
  perform public._seed_taxonomy_entry(1, 'Healthcare & Medicine', 8, 'Medical Administration', array['Hospital Administrator', 'Health Records Officer', 'Medical Receptionist', 'Clinic Manager', 'Health Information Officer']);

  -- 2. Education & Academia
  perform public._seed_taxonomy_entry(2, 'Education & Academia', 1, 'Primary Education', array['Primary School Teacher', 'Upper Primary Teacher', 'Lower Primary Teacher', 'Primary Head Teacher', 'Teaching Assistant']);
  perform public._seed_taxonomy_entry(2, 'Education & Academia', 2, 'Secondary Education', array['Secondary School Teacher', 'Mathematics & Physics Teacher', 'Biology & Chemistry Teacher', 'English & Literature Teacher', 'Director of Studies']);
  perform public._seed_taxonomy_entry(2, 'Education & Academia', 3, 'Higher Education', array['University Lecturer', 'Senior Lecturer', 'Teaching Fellow', 'Academic Researcher', 'Department Head']);
  perform public._seed_taxonomy_entry(2, 'Education & Academia', 4, 'Early Childhood Education', array['Nursery Teacher', 'Early Childhood Educator', 'Kindergarten Assistant', 'Montessori Teacher', 'Preschool Coordinator']);
  perform public._seed_taxonomy_entry(2, 'Education & Academia', 5, 'Special Needs Education', array['Special Needs Teacher', 'Inclusive Education Specialist', 'Sign Language Instructor', 'Speech Therapy Aide', 'Learning Support Assistant']);
  perform public._seed_taxonomy_entry(2, 'Education & Academia', 6, 'Vocational Training', array['Vocational Instructor', 'Technical Skills Trainer', 'ICT Trainer', 'Tailoring & Fashion Instructor', 'Mechanics Workshop Instructor']);
  perform public._seed_taxonomy_entry(2, 'Education & Academia', 7, 'Online Tutoring', array['Online Tutor', 'E-Learning Facilitator', 'Instructional Designer', 'Digital Curriculum Developer', 'Remote Language Coach']);
  perform public._seed_taxonomy_entry(2, 'Education & Academia', 8, 'Educational Administration', array['School Principal', 'Academic Registrar', 'School Bursar', 'Admissions Officer', 'Education Program Coordinator']);

  -- 3. Technology & IT
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 1, 'Software Development', array['Software Engineer', 'Backend Developer', 'Full-Stack Developer', 'Systems Architect', 'QA Automation Engineer']);
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 2, 'Web Development', array['Frontend Developer', 'Web Developer', 'React Developer', 'WordPress Developer', 'E-Commerce Web Specialist']);
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 3, 'Mobile App Development', array['Android Developer', 'iOS Developer', 'Flutter Developer', 'React Native Developer', 'Mobile QA Engineer']);
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 4, 'Cybersecurity', array['Cybersecurity Analyst', 'Information Security Officer', 'Penetration Tester', 'SOC Analyst', 'IT Security Auditor']);
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 5, 'Artificial Intelligence', array['Machine Learning Engineer', 'AI Engineer', 'NLP Specialist', 'Computer Vision Engineer', 'AI Prompt & Evaluation Specialist']);
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 6, 'Data Science', array['Data Scientist', 'Data Analyst', 'Business Intelligence Analyst', 'Data Engineer', 'Database Administrator']);
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 7, 'Cloud Computing', array['Cloud Engineer', 'DevOps Engineer', 'Site Reliability Engineer', 'AWS / GCP Solutions Architect', 'Linux Systems Administrator']);
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 8, 'IT Support', array['IT Support Specialist', 'Help Desk Technician', 'Desktop Support Engineer', 'Systems Support Officer', 'Field IT Technician']);
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 9, 'UI/UX Design', array['UI/UX Designer', 'Product Designer', 'UX Researcher', 'Interaction Designer', 'Design Systems Lead']);
  perform public._seed_taxonomy_entry(3, 'Technology & IT', 10, 'Networking', array['Network Engineer', 'Network Administrator', 'Fiber Optic Technician', 'NOC Engineer', 'Telecoms Field Engineer']);

  -- 4. Agriculture & Farming
  perform public._seed_taxonomy_entry(4, 'Agriculture & Farming', 1, 'Crop Farming', array['Agronomist', 'Farm Manager', 'Horticulture Supervisor', 'Coffee & Tea Extension Officer', 'Irrigation Technician']);
  perform public._seed_taxonomy_entry(4, 'Agriculture & Farming', 2, 'Livestock Farming', array['Livestock Farm Manager', 'Dairy Production Officer', 'Animal Nutritionist', 'Herdsman Supervisor', 'Ranch Operations Lead']);
  perform public._seed_taxonomy_entry(4, 'Agriculture & Farming', 3, 'Poultry Farming', array['Poultry Farm Manager', 'Hatchery Technician', 'Poultry Health Attendant', 'Broiler & Layer Supervisor', 'Feed Mill Operator']);
  perform public._seed_taxonomy_entry(4, 'Agriculture & Farming', 4, 'Fisheries & Aquaculture', array['Aquaculture Specialist', 'Fish Farm Manager', 'Fisheries Officer', 'Hatchery Manager', 'Cold Chain Fisheries Assistant']);
  perform public._seed_taxonomy_entry(4, 'Agriculture & Farming', 5, 'Agribusiness', array['Agribusiness Officer', 'Agricultural Commodity Trader', 'Outgrower Scheme Coordinator', 'Agro-Input Sales Manager', 'Produce Aggregation Lead']);
  perform public._seed_taxonomy_entry(4, 'Agriculture & Farming', 6, 'Agricultural Engineering', array['Agricultural Engineer', 'Tractor & Farm Machinery Technician', 'Post-Harvest Systems Engineer', 'Greenhouse Construction Technician', 'Water & Soil Engineer']);
  perform public._seed_taxonomy_entry(4, 'Agriculture & Farming', 7, 'Veterinary Services', array['Veterinary Doctor', 'Veterinary Clinical Officer', 'Animal Health Inspector', 'Artificial Insemination Technician', 'Vet Pharmacy Attendant']);
  perform public._seed_taxonomy_entry(4, 'Agriculture & Farming', 8, 'Agricultural Research', array['Agricultural Research Scientist', 'Seed Quality Analyst', 'Soil Laboratory Technician', 'Crop Protection Researcher', 'Agronomy Data Officer']);

  -- 5. Hospitality & Tourism
  perform public._seed_taxonomy_entry(5, 'Hospitality & Tourism', 1, 'Hotel Operations', array['Hotel General Manager', 'Front Office Manager', 'Night Auditor', 'Reservations Agent', 'Lodge Operations Manager']);
  perform public._seed_taxonomy_entry(5, 'Hospitality & Tourism', 2, 'Restaurant & Catering', array['Restaurant Manager', 'Waiter / Waitress', 'Barista', 'Bartender', 'Catering Supervisor']);
  perform public._seed_taxonomy_entry(5, 'Hospitality & Tourism', 3, 'Food Preparation', array['Executive Chef', 'Sous Chef', 'Pastry & Bakery Chef', 'Line Cook', 'Kitchen Steward']);
  perform public._seed_taxonomy_entry(5, 'Hospitality & Tourism', 4, 'Travel Agencies', array['Travel Consultant', 'Ticketing & Reservations Officer', 'Corporate Travel Coordinator', 'Visa & Travel Advisor', 'Travel Agency Manager']);
  perform public._seed_taxonomy_entry(5, 'Hospitality & Tourism', 5, 'Tour Operations', array['Safari Tour Guide', 'Tour Operations Manager', 'Driver Guide', 'Itinerary Planner', 'Eco-Tourism Coordinator']);
  perform public._seed_taxonomy_entry(5, 'Hospitality & Tourism', 6, 'Guest Relations', array['Guest Relations Officer', 'Concierge', 'VIP Hospitality Host', 'Front Desk Receptionist', 'Customer Experience Lead']);
  perform public._seed_taxonomy_entry(5, 'Hospitality & Tourism', 7, 'Event Hospitality', array['Banquet & Events Coordinator', 'Conference Services Manager', 'Wedding & Event Planner', 'Event Setup Supervisor', 'Hospitality Protocol Officer']);
  perform public._seed_taxonomy_entry(5, 'Hospitality & Tourism', 8, 'Housekeeping', array['Executive Housekeeper', 'Room Attendant', 'Laundry Supervisor', 'Public Area Cleaner', 'Camp & Lodge Steward']);

  -- 6. Aviation & Aerospace
  perform public._seed_taxonomy_entry(6, 'Aviation & Aerospace', 1, 'Piloting', array['Commercial Pilot', 'First Officer', 'Bush & Charter Pilot', 'Flight Instructor', 'Drone / UAV Pilot']);
  perform public._seed_taxonomy_entry(6, 'Aviation & Aerospace', 2, 'Cabin Crew', array['Cabin Crew Member', 'Senior Flight Attendant', 'In-Flight Services Purser', 'Cabin Safety Instructor', 'VIP Charter Attendant']);
  perform public._seed_taxonomy_entry(6, 'Aviation & Aerospace', 3, 'Airport Operations', array['Airport Operations Officer', 'Flight Dispatcher', 'Passenger Services Agent', 'Check-In Supervisor', 'Terminal Duty Manager']);
  perform public._seed_taxonomy_entry(6, 'Aviation & Aerospace', 4, 'Aircraft Maintenance', array['Aircraft Maintenance Engineer', 'Avionics Technician', 'Airframe & Powerplant Mechanic', 'Aircraft Quality Inspector', 'Line Maintenance Technician']);
  perform public._seed_taxonomy_entry(6, 'Aviation & Aerospace', 5, 'Air Traffic Services', array['Air Traffic Controller', 'Aeronautical Information Officer', 'Flight Operations Coordinator', 'Aviation Meteorologist', 'Airspace Safety Analyst']);
  perform public._seed_taxonomy_entry(6, 'Aviation & Aerospace', 6, 'Aviation Security', array['Aviation Security Officer', 'Passenger Screening Supervisor', 'Airside Access Controller', 'Cargo Security Inspector', 'Aviation Compliance Officer']);
  perform public._seed_taxonomy_entry(6, 'Aviation & Aerospace', 7, 'Ground Handling', array['Ramp Agent', 'Aircraft Loadmaster', 'Baggage Handling Supervisor', 'Ground Support Equipment Operator', 'Turnaround Coordinator']);
  perform public._seed_taxonomy_entry(6, 'Aviation & Aerospace', 8, 'Aviation Administration', array['Airline Station Manager', 'Aviation Regulatory Officer', 'Flight Scheduling Analyst', 'Air Cargo Sales Executive', 'Aviation Safety Manager']);

  -- 7. Film, Media & Entertainment
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 1, 'Film Production', array['Film Producer', 'Film Director', 'Production Coordinator', 'Line Producer', 'Scriptwriter']);
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 2, 'Photography', array['Commercial Photographer', 'Event Photographer', 'Photojournalist', 'Studio Portrait Photographer', 'Photo Retoucher']);
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 3, 'Videography', array['Videographer', 'Director of Photography', 'Camera Operator', 'Drone Cinematographer', 'Lighting & Grip Technician']);
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 4, 'Video Editing', array['Video Editor', 'Colorist', 'Post-Production Supervisor', 'YouTube & Social Video Editor', 'News Package Editor']);
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 5, 'Journalism', array['News Reporter', 'Investigative Journalist', 'Sub-Editor', 'Business & Finance Writer', 'Communications Officer']);
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 6, 'Broadcasting', array['Broadcast Producer', 'Broadcast Engineer', 'Live Stream Technician', 'Master Control Operator', 'Outside Broadcast Coordinator']);
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 7, 'Radio & Television', array['Radio Presenter', 'TV News Anchor', 'Programmes Director', 'Radio Producer', 'Studio Floor Manager']);
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 8, 'Music & Audio Production', array['Music Producer', 'Sound Engineer', 'Mixing & Mastering Engineer', 'Podcast Producer', 'Voice-Over Artist']);
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 9, 'Content Creation', array['Digital Content Creator', 'Social Media Manager', 'Copywriter', 'Brand Storyteller', 'Creative Director']);
  perform public._seed_taxonomy_entry(7, 'Film, Media & Entertainment', 10, 'Animation', array['2D/3D Animator', 'Motion Graphics Designer', 'VFX Artist', 'Storyboard Artist', 'Character Modeler']);

  -- 8. Sports & Recreation
  perform public._seed_taxonomy_entry(8, 'Sports & Recreation', 1, 'Professional Sports', array['Professional Athlete', 'Football Player', 'Track & Field Athlete', 'Basketball Player', 'Club Team Captain']);
  perform public._seed_taxonomy_entry(8, 'Sports & Recreation', 2, 'Sports Coaching', array['Head Coach', 'Assistant Coach', 'Youth Academy Coach', 'Goalkeeping Coach', 'Strength & Conditioning Coach']);
  perform public._seed_taxonomy_entry(8, 'Sports & Recreation', 3, 'Fitness Training', array['Personal Fitness Trainer', 'Gym Instructor', 'Aerobics & Group Fitness Coach', 'Pilates & Mobility Trainer', 'Wellness Coach']);
  perform public._seed_taxonomy_entry(8, 'Sports & Recreation', 4, 'Sports Management', array['Sports Club Manager', 'Athletic Director', 'Team Operations Manager', 'Talent Scout', 'Sports Agent']);
  perform public._seed_taxonomy_entry(8, 'Sports & Recreation', 5, 'Sports Medicine', array['Sports Physiotherapist', 'Team Doctor', 'Athletic Rehabilitation Specialist', 'Sports Massage Therapist', 'Sports Nutritionist']);
  perform public._seed_taxonomy_entry(8, 'Sports & Recreation', 6, 'Refereeing', array['Certified Match Referee', 'Assistant Referee', 'Match Commissioner', 'Tournament Umpire', 'Officiating Coordinator']);
  perform public._seed_taxonomy_entry(8, 'Sports & Recreation', 7, 'Recreation Management', array['Recreation Center Manager', 'Swimming Pool Lifeguard', 'Outdoor Adventure Coordinator', 'Sports Facility Supervisor', 'Community Recreation Officer']);
  perform public._seed_taxonomy_entry(8, 'Sports & Recreation', 8, 'Sports Marketing', array['Sports Marketing Manager', 'Sponsorships Executive', 'Sports Events Promoter', 'Fan Engagement Coordinator', 'Sports Media Officer']);

  -- 9. Fashion & Beauty
  perform public._seed_taxonomy_entry(9, 'Fashion & Beauty', 1, 'Fashion Design', array['Fashion Designer', 'Pattern Maker', 'Creative Apparel Designer', 'Bridal & Couture Designer', 'Textile Designer']);
  perform public._seed_taxonomy_entry(9, 'Fashion & Beauty', 2, 'Tailoring', array['Master Tailor', 'Seamstress / Dressmaker', 'Bespoke Suit Tailor', 'Alterations Specialist', 'Garment Finisher']);
  perform public._seed_taxonomy_entry(9, 'Fashion & Beauty', 3, 'Hairdressing', array['Hair Stylist', 'Braiding & Natural Hair Specialist', 'Salon Manager', 'Hair Colorist', 'Wig Making Specialist']);
  perform public._seed_taxonomy_entry(9, 'Fashion & Beauty', 4, 'Barbering', array['Senior Barber', 'Grooming Specialist', 'Barbershop Manager', 'Apprentice Barber', 'Beard & Fade Stylist']);
  perform public._seed_taxonomy_entry(9, 'Fashion & Beauty', 5, 'Makeup Artistry', array['Makeup Artist', 'Bridal Makeup Specialist', 'Editorial & Film Makeup Artist', 'Beauty Counter Advisor', 'Cosmetics Brand Trainer']);
  perform public._seed_taxonomy_entry(9, 'Fashion & Beauty', 6, 'Skincare & Cosmetics', array['Esthetician', 'Skincare Specialist', 'Spa Therapist', 'Cosmetic Formulation Assistant', 'Beauty Clinic Consultant']);
  perform public._seed_taxonomy_entry(9, 'Fashion & Beauty', 7, 'Nail Technology', array['Nail Technician', 'Manicure & Pedicure Specialist', 'Acrylic & Gel Nail Artist', 'Nail Salon Supervisor', 'Hand & Foot Care Therapist']);
  perform public._seed_taxonomy_entry(9, 'Fashion & Beauty', 8, 'Fashion Retail', array['Boutique Manager', 'Fashion Sales Associate', 'Visual Merchandiser', 'Apparel Buyer', 'Showroom Stylist']);
  perform public._seed_taxonomy_entry(9, 'Fashion & Beauty', 9, 'Modelling & Styling', array['Fashion Model', 'Commercial Model', 'Wardrobe Stylist', 'Personal Shopper', 'Runway Coordinator']);

  -- 10. Construction & Skilled Trades
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 1, 'Civil Construction', array['Civil Engineer', 'Site Engineer', 'Construction Project Manager', 'Site Foreman', 'Road & Drainage Technician']);
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 2, 'Architecture', array['Architect', 'Architectural Draughtsperson', 'CAD / BIM Modeler', 'Landscape Architect', 'Interior Architect']);
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 3, 'Electrical Installation', array['Licensed Electrician', 'Industrial Electrical Technician', 'Building Wireman', 'Electrical Site Supervisor', 'Generator & Switchgear Technician']);
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 4, 'Plumbing', array['Plumber', 'Pipefitter', 'Sanitary & Water Supply Technician', 'HVAC & Plumbing Installer', 'Maintenance Plumber']);
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 5, 'Welding & Fabrication', array['Welder', 'Metal Fabricator', 'Structural Steel Welder', 'Aluminum & Steel Glazier', 'TIG/MIG Welder']);
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 6, 'Masonry', array['Mason / Bricklayer', 'Concrete Finisher', 'Tile & Stone Setter', 'Plasterer', 'Paving Specialist']);
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 7, 'Carpentry', array['Carpenter', 'Joiner & Cabinet Maker', 'Roofing & Formwork Carpenter', 'Furniture Maker', 'Woodwork Finisher']);
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 8, 'Painting & Decoration', array['House Painter', 'Industrial Painter', 'Interior Decorator', 'Gypsum & Ceiling Installer', 'Wall Finish Specialist']);
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 9, 'Quantity Surveying', array['Quantity Surveyor', 'Cost Estimator', 'Contracts & Procurement Surveyor', 'Assistant Quantity Surveyor', 'Tender & BOQ Analyst']);
  perform public._seed_taxonomy_entry(10, 'Construction & Skilled Trades', 10, 'Building Inspection', array['Building Inspector', 'Clerk of Works', 'Structural Quality Inspector', 'Construction Safety Officer', 'Materials Testing Technician']);

  -- 11. Finance & Accounting
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 1, 'Accounting', array['Accountant', 'Senior Accountant', 'Assistant Accountant', 'Accounts Payable / Receivable Officer', 'Finance Manager']);
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 2, 'Auditing', array['Internal Auditor', 'External Audit Associate', 'Audit Manager', 'Forensic Auditor', 'Risk & Audit Analyst']);
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 3, 'Banking', array['Bank Teller', 'Relationship Manager', 'Branch Operations Manager', 'Treasury Officer', 'Digital Banking Specialist']);
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 4, 'Insurance', array['Insurance Underwriter', 'Claims Officer', 'Insurance Sales Executive', 'Bancassurance Officer', 'Actuarial Analyst']);
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 5, 'Taxation', array['Tax Accountant', 'URA Tax Compliance Officer', 'Tax Advisory Associate', 'VAT & PAYE Specialist', 'Transfer Pricing Analyst']);
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 6, 'Financial Planning', array['Financial Planner', 'Budget & FP&A Analyst', 'Wealth Advisor', 'Corporate Finance Officer', 'Grants Finance Officer']);
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 7, 'Investment Analysis', array['Investment Analyst', 'Portfolio Manager', 'Private Equity Associate', 'Capital Markets Analyst', 'Fund Administrator']);
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 8, 'Credit Management', array['Credit Analyst', 'Loans Officer', 'Credit Risk Manager', 'Debt Recovery Officer', 'SME Lending Specialist']);
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 9, 'Microfinance', array['Microfinance Loans Officer', 'SACCO Manager', 'Field Credit Mobilizer', 'Group Lending Coordinator', 'SACCO Cashier']);
  perform public._seed_taxonomy_entry(11, 'Finance & Accounting', 10, 'Payroll Administration', array['Payroll Officer', 'Compensation & Benefits Specialist', 'HR & Payroll Administrator', 'Payroll Accountant', 'NSSF & Statutory Compliance Clerk']);

  -- 12. Transport & Logistics
  perform public._seed_taxonomy_entry(12, 'Transport & Logistics', 1, 'Commercial Driving', array['Heavy Truck Driver', 'Executive Company Driver', 'Field Project Driver', 'Long-Haul East Africa Driver', 'Van Delivery Driver']);
  perform public._seed_taxonomy_entry(12, 'Transport & Logistics', 2, 'Motorcycle Delivery', array['Delivery Rider', 'Courier Rider', 'Last-Mile Dispatch Rider', 'Express Parcel Rider', 'Rider Team Lead']);
  perform public._seed_taxonomy_entry(12, 'Transport & Logistics', 3, 'Freight & Shipping', array['Freight Forwarding Officer', 'Air & Sea Cargo Coordinator', 'Cross-Border Logistics Officer', 'Import / Export Coordinator', 'Shipping Documentation Clerk']);
  perform public._seed_taxonomy_entry(12, 'Transport & Logistics', 4, 'Warehouse Operations', array['Warehouse Manager', 'Stores & Inventory Clerk', 'Forklift Operator', 'Warehouse Picker & Packer', 'Receiving & Dispatch Officer']);
  perform public._seed_taxonomy_entry(12, 'Transport & Logistics', 5, 'Supply Chain Management', array['Supply Chain Manager', 'Procurement & Logistics Officer', 'Demand Planner', 'Vendor Relations Coordinator', 'Supply Chain Analyst']);
  perform public._seed_taxonomy_entry(12, 'Transport & Logistics', 6, 'Fleet Management', array['Fleet Manager', 'Transport Coordinator', 'Vehicle Tracking Officer', 'Fuel & Maintenance Controller', 'Fleet Safety Supervisor']);
  perform public._seed_taxonomy_entry(12, 'Transport & Logistics', 7, 'Dispatch & Distribution', array['Dispatch Supervisor', 'Route Planning Coordinator', 'Distribution Center Lead', 'Last-Mile Operations Officer', 'Load Scheduling Clerk']);
  perform public._seed_taxonomy_entry(12, 'Transport & Logistics', 8, 'Public Transport', array['Bus & Coach Driver', 'Transit Operations Supervisor', 'Ticketing & Stage Coordinator', 'Passenger Safety Marshal', 'Shuttle Service Driver']);
  perform public._seed_taxonomy_entry(12, 'Transport & Logistics', 9, 'Customs & Clearing', array['Customs Clearing Agent', 'Import Declarations Officer', 'Border Clearance Coordinator', 'Tariff & Valuation Clerk', 'Bonded Warehouse Officer']);

  -- 13. Manufacturing & Production
  perform public._seed_taxonomy_entry(13, 'Manufacturing & Production', 1, 'Food Processing', array['Food Production Supervisor', 'Food Technologist', 'Mill & Grain Processing Operator', 'Dairy Processing Technician', 'Food Safety & Hygiene Officer']);
  perform public._seed_taxonomy_entry(13, 'Manufacturing & Production', 2, 'Beverage Production', array['Beverage Plant Operator', 'Brewing & Fermentation Technician', 'Bottling Line Supervisor', 'Quality Lab Chemist', 'Water & Juice Line Operator']);
  perform public._seed_taxonomy_entry(13, 'Manufacturing & Production', 3, 'Textile Manufacturing', array['Garment Production Supervisor', 'Industrial Sewing Machine Operator', 'Textile Quality Inspector', 'Fabric Cutting Technician', 'Apparel Line Manager']);
  perform public._seed_taxonomy_entry(13, 'Manufacturing & Production', 4, 'Industrial Production', array['Production Manager', 'Shift Production Supervisor', 'Assembly Line Worker', 'Plant Operations Coordinator', 'Process Engineer']);
  perform public._seed_taxonomy_entry(13, 'Manufacturing & Production', 5, 'Machine Operations', array['CNC / Lathe Machine Operator', 'Extrusion & Molding Operator', 'Boiler Operator', 'Printing Press Operator', 'Industrial Machine Attendant']);
  perform public._seed_taxonomy_entry(13, 'Manufacturing & Production', 6, 'Quality Control', array['Quality Control Officer', 'Quality Assurance Manager', 'Laboratory QC Analyst', 'ISO / UNBS Standards Officer', 'Batch Inspection Technician']);
  perform public._seed_taxonomy_entry(13, 'Manufacturing & Production', 7, 'Packaging', array['Packaging Line Operator', 'Packaging Supervisor', 'Labeling & Sealing Technician', 'Packaging Materials Coordinator', 'Automated Packing Technician']);
  perform public._seed_taxonomy_entry(13, 'Manufacturing & Production', 8, 'Factory Maintenance', array['Plant Maintenance Engineer', 'Industrial Millwright', 'Factory Electrical Technician', 'Preventive Maintenance Technician', 'Utilities & Compressor Mechanic']);
  perform public._seed_taxonomy_entry(13, 'Manufacturing & Production', 9, 'Production Planning', array['Production Planner', 'Materials Requirements Planner', 'Factory Scheduler', 'Inventory & WIP Controller', 'Lean Manufacturing Coordinator']);

  -- 14. Retail & E-commerce
  perform public._seed_taxonomy_entry(14, 'Retail & E-commerce', 1, 'Supermarket Operations', array['Supermarket Branch Manager', 'Shelf Replenishment Attendant', 'Department Supervisor', 'Bakery & Deli Counter Staff', 'Store Loss Prevention Officer']);
  perform public._seed_taxonomy_entry(14, 'Retail & E-commerce', 2, 'Shop Management', array['Retail Store Manager', 'Assistant Shop Manager', 'Branch Operations Lead', 'Showroom Manager', 'Shift Supervisor']);
  perform public._seed_taxonomy_entry(14, 'Retail & E-commerce', 3, 'Sales & Merchandising', array['Field Sales Representative', 'Brand Merchandiser', 'Retail Sales Executive', 'Key Account Sales Lead', 'Promotional Brand Ambassador']);
  perform public._seed_taxonomy_entry(14, 'Retail & E-commerce', 4, 'Cashier Services', array['Retail Cashier', 'Head Cashier', 'Mobile Money & POS Cashier', 'Front-End Checkout Supervisor', 'Customer Billing Clerk']);
  perform public._seed_taxonomy_entry(14, 'Retail & E-commerce', 5, 'Online Store Management', array['E-Commerce Manager', 'Marketplace Seller Coordinator', 'Digital Catalog Specialist', 'Online Order Fulfillment Lead', 'Conversion & Growth Specialist']);
  perform public._seed_taxonomy_entry(14, 'Retail & E-commerce', 6, 'Customer Relations', array['Customer Service Representative', 'Call Center Agent', 'Client Care Coordinator', 'After-Sales Support Officer', 'Customer Retention Specialist']);
  perform public._seed_taxonomy_entry(14, 'Retail & E-commerce', 7, 'Inventory Management', array['Inventory Controller', 'Stock Auditor', 'Merchandise Replenishment Analyst', 'Stockroom Supervisor', 'Cycle Count Clerk']);
  perform public._seed_taxonomy_entry(14, 'Retail & E-commerce', 8, 'Product Distribution', array['FMCG Territory Distributor', 'Route Sales Van Driver', 'Regional Distribution Officer', 'Channel Partner Manager', 'Trade Marketing Representative']);
  perform public._seed_taxonomy_entry(14, 'Retail & E-commerce', 9, 'Wholesale Operations', array['Wholesale Depot Manager', 'B2B Wholesale Sales Lead', 'Bulk Order Coordinator', 'Depot Stock Supervisor', 'Wholesale Account Executive']);

  -- 15. Law & Legal Services
  perform public._seed_taxonomy_entry(15, 'Law & Legal Services', 1, 'Legal Practice', array['Advocate', 'Associate Lawyer', 'Managing Partner', 'Legal Counsel', 'Pupil Advocate']);
  perform public._seed_taxonomy_entry(15, 'Law & Legal Services', 2, 'Corporate Law', array['Corporate Legal Counsel', 'Company Secretary', 'M&A & Commercial Lawyer', 'Banking & Finance Lawyer', 'Contract Drafting Specialist']);
  perform public._seed_taxonomy_entry(15, 'Law & Legal Services', 3, 'Criminal Law', array['Criminal Defense Advocate', 'State Prosecutor', 'Criminal Trial Associate', 'Legal Aid Criminal Counsel', 'Case Brief Researcher']);
  perform public._seed_taxonomy_entry(15, 'Law & Legal Services', 4, 'Civil Litigation', array['Litigation Advocate', 'Dispute Resolution Counsel', 'Arbitration & Mediation Specialist', 'Land & Property Litigator', 'Employment Law Advocate']);
  perform public._seed_taxonomy_entry(15, 'Law & Legal Services', 5, 'Legal Research', array['Legal Researcher', 'Policy & Legislative Analyst', 'Case Law Researcher', 'Human Rights Legal Researcher', 'Law Reform Associate']);
  perform public._seed_taxonomy_entry(15, 'Law & Legal Services', 6, 'Paralegal Services', array['Paralegal', 'Legal Assistant', 'Conveyancing Clerk', 'Intellectual Property Paralegal', 'Litigation Support Clerk']);
  perform public._seed_taxonomy_entry(15, 'Law & Legal Services', 7, 'Legal Administration', array['Law Firm Administrator', 'Legal Secretary', 'Chambers Practice Manager', 'Legal Records Officer', 'Client Intake Coordinator']);
  perform public._seed_taxonomy_entry(15, 'Law & Legal Services', 8, 'Compliance', array['Regulatory Compliance Officer', 'AML / KYC Compliance Analyst', 'Data Protection Officer', 'Corporate Governance Officer', 'Ethics & Risk Manager']);
  perform public._seed_taxonomy_entry(15, 'Law & Legal Services', 9, 'Court Administration', array['Court Clerk', 'Judicial Assistant', 'Court Interpreter', 'Registry & Filing Officer', 'Process Server']);

  -- 16. Energy & Environment
  perform public._seed_taxonomy_entry(16, 'Energy & Environment', 1, 'Solar Energy', array['Solar Installation Technician', 'Solar PV Systems Engineer', 'Off-Grid Solar Sales Lead', 'Solar Maintenance Technician', 'Mini-Grid Project Engineer']);
  perform public._seed_taxonomy_entry(16, 'Energy & Environment', 2, 'Renewable Energy', array['Renewable Energy Engineer', 'Biomass & Clean Cooking Specialist', 'Hydro Power Operations Engineer', 'Clean Energy Project Manager', 'Energy Access Analyst']);
  perform public._seed_taxonomy_entry(16, 'Energy & Environment', 3, 'Electrical Power', array['Electrical Power Engineer', 'Substation Technician', 'Power Linesman', 'Grid Control Operator', 'High Voltage Commissioning Engineer']);
  perform public._seed_taxonomy_entry(16, 'Energy & Environment', 4, 'Oil & Gas', array['Petroleum Engineer', 'Pipeline Construction Supervisor', 'HSE Oilfield Officer', 'Downstream Depot Operations Lead', 'Drilling & Rig Technician']);
  perform public._seed_taxonomy_entry(16, 'Energy & Environment', 5, 'Environmental Management', array['Environmental Impact Specialist', 'NEMA Compliance Officer', 'Conservation Officer', 'Forestry & Land Use Officer', 'Environmental Field Technician']);
  perform public._seed_taxonomy_entry(16, 'Energy & Environment', 6, 'Waste Management', array['Waste Management Supervisor', 'Recycling Plant Coordinator', 'Sanitation & Solid Waste Officer', 'Hazardous Waste Specialist', 'Circular Economy Lead']);
  perform public._seed_taxonomy_entry(16, 'Energy & Environment', 7, 'Climate Research', array['Climate Change Analyst', 'Carbon Markets Specialist', 'GIS & Remote Sensing Officer', 'Sustainability Reporting Analyst', 'Meteorological Data Researcher']);
  perform public._seed_taxonomy_entry(16, 'Energy & Environment', 8, 'Water Resources', array['Water & Sanitation Engineer', 'Hydrologist', 'Borehole & Pump Technician', 'Water Quality Analyst', 'Rural Water Supply Coordinator']);
  perform public._seed_taxonomy_entry(16, 'Energy & Environment', 9, 'Energy Engineering', array['Energy Auditor', 'Mechanical & Thermal Engineer', 'Industrial Energy Efficiency Lead', 'Power Systems Planner', 'SCADA & Metering Engineer']);

  -- 17. Real Estate & Property
  perform public._seed_taxonomy_entry(17, 'Real Estate & Property', 1, 'Property Sales', array['Property Sales Executive', 'Real Estate Sales Manager', 'New Developments Sales Advisor', 'Land Sales Consultant', 'Client Viewing Coordinator']);
  perform public._seed_taxonomy_entry(17, 'Real Estate & Property', 2, 'Property Management', array['Property Manager', 'Estate Caretaker', 'Residential Portfolio Manager', 'Commercial Building Manager', 'Tenant Relations Officer']);
  perform public._seed_taxonomy_entry(17, 'Real Estate & Property', 3, 'Real Estate Agency', array['Real Estate Broker', 'Licensed Estate Agent', 'Property Listing Specialist', 'Relocation Consultant', 'Agency Branch Lead']);
  perform public._seed_taxonomy_entry(17, 'Real Estate & Property', 4, 'Property Valuation', array['Registered Property Valuer', 'Valuation Surveyor', 'Mortgage Appraisal Officer', 'Real Estate Market Analyst', 'Asset Valuation Assistant']);
  perform public._seed_taxonomy_entry(17, 'Real Estate & Property', 5, 'Land Surveying', array['Licensed Land Surveyor', 'Topographical Survey Technician', 'GIS Mapping Specialist', 'Boundary & Cadastral Assistant', 'Drone Survey Operator']);
  perform public._seed_taxonomy_entry(17, 'Real Estate & Property', 6, 'Facilities Management', array['Facilities Manager', 'Building Maintenance Supervisor', 'HVAC & Utilities Coordinator', 'Office Space & Grounds Lead', 'Janitorial Services Manager']);
  perform public._seed_taxonomy_entry(17, 'Real Estate & Property', 7, 'Property Development', array['Real Estate Development Manager', 'Project Feasibility Analyst', 'Housing Estate Coordinator', 'Land Acquisition Specialist', 'Development Approvals Officer']);
  perform public._seed_taxonomy_entry(17, 'Real Estate & Property', 8, 'Leasing & Rentals', array['Leasing Officer', 'Commercial Leasing Specialist', 'Short-Stay & Serviced Apartment Host', 'Rental Collections Clerk', 'Lease Administration Officer']);

  -- 18. Security & Emergency Services
  perform public._seed_taxonomy_entry(18, 'Security & Emergency Services', 1, 'Private Security', array['Security Guard', 'Armed Escort Guard', 'Patrol Supervisor', 'VIP Close Protection Officer', 'Access Control Guard']);
  perform public._seed_taxonomy_entry(18, 'Security & Emergency Services', 2, 'Corporate Security', array['Corporate Security Manager', 'Bank & Cash-in-Transit Officer', 'Facility Security Coordinator', 'Fraud & Physical Security Analyst', 'Investigations Officer']);
  perform public._seed_taxonomy_entry(18, 'Security & Emergency Services', 3, 'Fire & Rescue', array['Firefighter', 'Fire Safety Officer', 'Industrial Fire Marshal', 'Fire Equipment Inspector', 'Rescue Operations Technician']);
  perform public._seed_taxonomy_entry(18, 'Security & Emergency Services', 4, 'Emergency Response', array['Emergency Medical Technician', 'Ambulance Paramedic', 'Disaster Response Coordinator', 'First Aid & Trauma Responder', 'Emergency Dispatch Operator']);
  perform public._seed_taxonomy_entry(18, 'Security & Emergency Services', 5, 'Occupational Safety', array['HSE Officer', 'Occupational Health & Safety Manager', 'Workplace Safety Inspector', 'Industrial Hygiene Coordinator', 'Safety Training Instructor']);
  perform public._seed_taxonomy_entry(18, 'Security & Emergency Services', 6, 'Risk Management', array['Enterprise Risk Manager', 'Business Continuity Specialist', 'Security Risk Assessor', 'Crisis Response Lead', 'Insurance & Loss Control Officer']);
  perform public._seed_taxonomy_entry(18, 'Security & Emergency Services', 7, 'CCTV & Security Systems', array['CCTV Control Room Operator', 'Security Systems Technician', 'Biometric & Access Control Installer', 'Alarm Monitoring Specialist', 'Surveillance Network Engineer']);
  perform public._seed_taxonomy_entry(18, 'Security & Emergency Services', 8, 'Security Administration', array['Security Operations Manager', 'Guard Roster Coordinator', 'Security Logistics Officer', 'Fleet & Armory Clerk', 'Compliance & Licensing Coordinator']);

  -- 19. NGOs & Social Development
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 1, 'Community Development', array['Community Development Officer', 'Livelihoods Project Officer', 'Youth Empowerment Coordinator', 'Women’s Economic Inclusion Lead', 'Village Savings Mobilizer']);
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 2, 'Humanitarian Assistance', array['Humanitarian Response Officer', 'Emergency Relief Coordinator', 'Food Security & Cash Transfer Officer', 'WASH Field Officer', 'Camp Coordination Officer']);
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 3, 'Social Work', array['Social Worker', 'Case Management Officer', 'Psychosocial Support Counselor', 'Family Welfare Officer', 'Community Case Worker']);
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 4, 'Child Protection', array['Child Protection Officer', 'Safeguarding Specialist', 'Orphans & Vulnerable Children Coordinator', 'Youth Protection Caseworker', 'Education in Emergencies Officer']);
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 5, 'Refugee Support', array['Refugee Settlement Coordinator', 'Protection & Legal Aid Officer', 'Resettlement Caseworker', 'Community Interpreter', 'Refugee Livelihoods Specialist']);
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 6, 'Project Management', array['Programme Manager', 'Project Coordinator', 'Field Operations Lead', 'Partnership & Sub-Grants Officer', 'Country Director']);
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 7, 'Monitoring & Evaluation', array['Monitoring & Evaluation Officer', 'MEAL Manager', 'Data & Impact Analyst', 'Field Enumeration Supervisor', 'Learning & Accountability Lead']);
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 8, 'Fundraising', array['Grants & Fundraising Manager', 'Donor Relations Officer', 'Proposal Writer', 'Resource Mobilization Lead', 'Corporate Partnerships Coordinator']);
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 9, 'Public Health Programmes', array['HIV/AIDS Programme Officer', 'Reproductive Health Coordinator', 'Nutrition Programme Specialist', 'Malaria Control Field Lead', 'Health Systems Strengthening Advisor']);
  perform public._seed_taxonomy_entry(19, 'NGOs & Social Development', 10, 'Research & Advocacy', array['Policy & Advocacy Officer', 'Social Research Analyst', 'Human Rights Monitor', 'Communications & Advocacy Lead', 'Qualitative Field Researcher']);

  -- 20. Automotive & Mechanical Services
  perform public._seed_taxonomy_entry(20, 'Automotive & Mechanical Services', 1, 'Motor Vehicle Mechanics', array['Motor Vehicle Mechanic', 'Diesel Engine Mechanic', 'Workshop Supervisor', 'Transmission & Gearbox Specialist', 'Light Vehicle Technician']);
  perform public._seed_taxonomy_entry(20, 'Automotive & Mechanical Services', 2, 'Auto Electrical', array['Auto Electrician', 'Vehicle Wiring & Alternator Technician', 'Car AC & Climate Technician', 'Automotive Battery Specialist', 'Starter & Ignition Technician']);
  perform public._seed_taxonomy_entry(20, 'Automotive & Mechanical Services', 3, 'Motorcycle Mechanics', array['Motorcycle Mechanic', 'Boda-Boda Service Technician', 'Electric Motorcycle Technician', 'Small Engine Repair Specialist', 'Two-Wheeler Parts Technician']);
  perform public._seed_taxonomy_entry(20, 'Automotive & Mechanical Services', 4, 'Vehicle Diagnostics', array['Automotive Diagnostics Technician', 'OBD & ECU Specialist', 'Hybrid & EV Systems Technician', 'Electronic Fuel Injection Specialist', 'Workshop Diagnostic Lead']);
  perform public._seed_taxonomy_entry(20, 'Automotive & Mechanical Services', 5, 'Automotive Engineering', array['Automotive Engineer', 'Fleet Technical Inspector', 'Aftersales Service Manager', 'Workshop Service Advisor', 'Spare Parts Technical Lead']);
  perform public._seed_taxonomy_entry(20, 'Automotive & Mechanical Services', 6, 'Bodywork & Spray Painting', array['Panel Beater', 'Automotive Spray Painter', 'Chassis & Collision Repair Technician', 'Vehicle Detailing Specialist', 'Auto Glass Installer']);
  perform public._seed_taxonomy_entry(20, 'Automotive & Mechanical Services', 7, 'Vehicle Inspection', array['Vehicle Inspection Officer', 'Roadworthiness Inspector', 'Pre-Purchase Car Inspector', 'Emissions & Brake Tester', 'Quality Control Workshop Lead']);
  perform public._seed_taxonomy_entry(20, 'Automotive & Mechanical Services', 8, 'Tyre & Wheel Services', array['Tyre & Wheel Technician', 'Wheel Alignment Specialist', 'Suspension & Steering Mechanic', 'Mobile Tyre Breakdown Technician', 'Tyre Bay Supervisor']);
  perform public._seed_taxonomy_entry(20, 'Automotive & Mechanical Services', 9, 'Heavy Equipment Maintenance', array['Heavy Equipment Mechanic', 'Earthmoving & Excavator Technician', 'Hydraulic Systems Mechanic', 'Diesel Generator Technician', 'Crane & Forklift Maintenance Engineer']);
end $$;

drop function if exists public._seed_taxonomy_entry(integer, text, integer, text, text[]);

-- 6. Safe Backfill of Legacy Job & Company Sector References (Preserving all existing text & applications)
with legacy_map(old_cat, new_sector) as (
  values
    ('Engineering & IT', 'Technology & IT'),
    ('Finance & Banking', 'Finance & Accounting'),
    ('Telecom & Mobile Money', 'Technology & IT'),
    ('Telecoms & Networks', 'Technology & IT'),
    ('Healthcare & NGOs', 'Healthcare & Medicine'),
    ('Agriculture & Agribusiness', 'Agriculture & Farming'),
    ('Energy & Infrastructure', 'Energy & Environment'),
    ('Sales & Marketing', 'Retail & E-commerce'),
    ('Operations & Logistics', 'Transport & Logistics')
)
update public.jobs j
set sector_id = s.id
from public.sectors s
left join legacy_map lm on lower(lm.new_sector) = lower(s.name)
where j.sector_id is null
  and (
    lower(trim(j.category)) = lower(s.name)
    or lower(trim(j.category)) = lower(coalesce(lm.old_cat, ''))
  );

with legacy_map(old_cat, new_sector) as (
  values
    ('Engineering & IT', 'Technology & IT'),
    ('Finance & Banking', 'Finance & Accounting'),
    ('Telecom & Mobile Money', 'Technology & IT'),
    ('Telecoms & Networks', 'Technology & IT'),
    ('Healthcare & NGOs', 'Healthcare & Medicine'),
    ('Agriculture & Agribusiness', 'Agriculture & Farming'),
    ('Energy & Infrastructure', 'Energy & Environment'),
    ('Sales & Marketing', 'Retail & E-commerce'),
    ('Operations & Logistics', 'Transport & Logistics')
)
update public.companies c
set sector_id = s.id
from public.sectors s
left join legacy_map lm on lower(lm.new_sector) = lower(s.name)
where c.sector_id is null
  and (
    lower(trim(c.industry)) = lower(s.name)
    or lower(trim(c.industry)) = lower(coalesce(lm.old_cat, ''))
  );

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
