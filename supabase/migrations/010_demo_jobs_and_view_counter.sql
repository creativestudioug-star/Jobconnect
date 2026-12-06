-- JobConnect256 Migration 010: Job View Counter, Deduplicated RPC & 15 Sample Ugandan Job Listings
-- Run this tenth in the Supabase SQL Editor after 001..009.
-- Non-destructive & idempotent: safe to re-run without duplicating or overwriting existing records.

-- =========================================================================
-- 1. EXTEND COMPANIES & JOBS SCHEMA
-- =========================================================================
alter table public.companies
  add column if not exists is_sample boolean not null default false;

alter table public.companies
  alter column owner_user_id drop not null;

alter table public.companies drop constraint if exists companies_owner_or_sample_check;
alter table public.companies
  add constraint companies_owner_or_sample_check
  check (owner_user_id is not null or is_sample = true);

create or replace function public.prevent_company_self_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and not public.is_jobconnect_admin() then
      new.verification_status := 'pending';
      new.is_sample := false;
    end if;
  elsif tg_op = 'UPDATE' then
    if auth.uid() is not null and not public.is_jobconnect_admin() then
      new.is_sample := old.is_sample;
      if new.verification_status = 'verified' and old.verification_status <> 'verified' then
        new.verification_status := 'pending';
      elsif new.verification_status not in ('pending') and new.verification_status <> old.verification_status then
        new.verification_status := old.verification_status;
      end if;
    end if;
  end if;
  return new;
end;
$$;

alter table public.jobs
  add column if not exists views_count integer not null default 0 check (views_count >= 0),
  add column if not exists skills text[] not null default '{}',
  add column if not exists application_method text not null default 'Apply online via JobConnect256 (CV + optional cover letter)',
  add column if not exists is_sample boolean not null default false;

create index if not exists idx_jobs_views_count
  on public.jobs (views_count desc);

-- Protect views_count and is_sample from direct client tampering
create or replace function public.guard_job_approval_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  comp_verified boolean;
  is_internal_view_rpc boolean;
begin
  is_internal_view_rpc := coalesce(current_setting('app.internal_job_counter_update', true), '') = '1';

  if not is_internal_view_rpc then
    if tg_op = 'INSERT' and auth.uid() is not null then
      new.views_count := 0;
      if not public.is_jobconnect_admin() then
        new.is_sample := false;
      end if;
    elsif tg_op = 'UPDATE' and auth.uid() is not null then
      new.views_count := old.views_count;
      if not public.is_jobconnect_admin() then
        new.is_sample := old.is_sample;
      end if;
    end if;
  end if;

  if auth.uid() is not null and not public.is_jobconnect_admin() then
    select (verification_status = 'verified') into comp_verified
    from public.companies
    where id = new.company_id;

    if tg_op = 'INSERT' then
      new.featured := false;
      if coalesce(comp_verified, false) then
        new.approval_status := 'approved';
      else
        new.approval_status := 'pending';
      end if;
    elsif tg_op = 'UPDATE' then
      new.featured := old.featured;
      if old.approval_status in ('pending', 'rejected') and new.approval_status = 'approved' then
        new.approval_status := old.approval_status;
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_jobs_approval_guard on public.jobs;
create trigger trg_jobs_approval_guard
  before insert or update on public.jobs
  for each row execute function public.guard_job_approval_status();

-- =========================================================================
-- 2. PRIVACY-SAFE JOB VIEWS TABLE & CONCURRENCY-SAFE RPC
-- =========================================================================
create table if not exists public.job_views (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  viewer_hash text not null,
  view_window timestamptz not null,
  created_at timestamptz not null default now(),
  constraint job_views_unique_window unique (job_id, viewer_hash, view_window)
);

create index if not exists idx_job_views_job_time
  on public.job_views (job_id, created_at desc);

alter table public.job_views enable row level security;
-- Zero anon/authenticated table policies: no visitor tracking data is exposed to clients.
revoke all on table public.job_views from anon, authenticated;

create or replace function public.record_job_view(
  p_job_id uuid,
  p_visitor_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_approval_status text;
  v_current_views integer;
  v_owner_user_id uuid;
  v_auth_uid uuid;
  v_clean_token text;
  v_identity text;
  v_viewer_hash text;
  v_window timestamptz;
  v_inserted_id uuid;
begin
  select j.approval_status, j.views_count, c.owner_user_id
  into v_approval_status, v_current_views, v_owner_user_id
  from public.jobs j
  join public.companies c on c.id = j.company_id
  where j.id = p_job_id;

  if not found then
    return jsonb_build_object(
      'counted', false,
      'reason', 'not_found',
      'views_count', 0
    );
  end if;

  if v_approval_status <> 'approved' then
    return jsonb_build_object(
      'counted', false,
      'reason', 'not_approved',
      'views_count', coalesce(v_current_views, 0)
    );
  end if;

  v_auth_uid := auth.uid();

  -- Never count the owning employer's own views/previews as public job views
  if v_auth_uid is not null and v_owner_user_id is not null and v_auth_uid = v_owner_user_id then
    return jsonb_build_object(
      'counted', false,
      'reason', 'owner_preview',
      'views_count', coalesce(v_current_views, 0)
    );
  end if;

  if v_auth_uid is not null then
    v_identity := 'user:' || v_auth_uid::text;
  else
    v_clean_token := trim(coalesce(p_visitor_token, ''));
    if v_clean_token !~ '^[A-Za-z0-9_-]{16,128}$' then
      return jsonb_build_object(
        'counted', false,
        'reason', 'invalid_visitor_token',
        'views_count', coalesce(v_current_views, 0)
      );
    end if;
    v_identity := 'anon:' || v_clean_token;
  end if;

  v_viewer_hash := encode(sha256(convert_to(v_identity, 'UTF8')), 'hex');
  -- 24-hour UTC window prevents repeated page refreshes from inflating views
  v_window := (date_trunc('day', timezone('UTC', now())) at time zone 'UTC');

  insert into public.job_views (job_id, viewer_hash, view_window)
  values (p_job_id, v_viewer_hash, v_window)
  on conflict (job_id, viewer_hash, view_window) do nothing
  returning id into v_inserted_id;

  if v_inserted_id is null then
    return jsonb_build_object(
      'counted', false,
      'reason', 'deduplicated',
      'views_count', coalesce(v_current_views, 0)
    );
  end if;

  perform set_config('app.internal_job_counter_update', '1', true);

  update public.jobs
  set views_count = views_count + 1
  where id = p_job_id
  returning views_count into v_current_views;

  return jsonb_build_object(
    'counted', true,
    'reason', 'recorded',
    'views_count', coalesce(v_current_views, 0)
  );
end;
$$;

revoke all on function public.record_job_view(uuid, text) from public;
grant execute on function public.record_job_view(uuid, text) to anon, authenticated;

-- =========================================================================
-- 3. IDEMPOTENT SEED OF 10 FICTIONAL SAMPLE EMPLOYERS & 15 UGANDAN JOBS
-- =========================================================================
create or replace function public._seed_sample_company(
  p_name text,
  p_slug text,
  p_industry text,
  p_location text,
  p_size text,
  p_founded integer,
  p_email text,
  p_phone text,
  p_brand_color text,
  p_summary text,
  p_mission text,
  p_benefits text[]
)
returns uuid
language plpgsql
as $$
declare
  v_sector_id uuid;
  v_company_id uuid;
begin
  select id into v_sector_id
  from public.sectors
  where lower(trim(name)) = lower(trim(p_industry))
  limit 1;

  insert into public.companies (
    owner_user_id,
    name,
    slug,
    industry,
    sector_id,
    location,
    size,
    founded_year,
    website,
    email,
    application_email,
    application_email_verified,
    application_delivery_mode,
    phone,
    ursb_number,
    verification_status,
    logo_key,
    brand_color,
    summary,
    mission,
    benefits,
    is_sample
  )
  values (
    null,
    p_name,
    p_slug,
    p_industry,
    v_sector_id,
    p_location,
    p_size,
    p_founded,
    '',
    lower(p_email),
    lower(p_email),
    false,
    'dashboard',
    p_phone,
    'SAMPLE-DEMO',
    'pending',
    'generic',
    p_brand_color,
    p_summary,
    p_mission,
    p_benefits,
    true
  )
  on conflict (slug) do nothing
  returning id into v_company_id;

  if v_company_id is null then
    select id into v_company_id
    from public.companies
    where slug = p_slug
    limit 1;
  end if;

  return v_company_id;
end;
$$;

create or replace function public._seed_sample_job(
  p_company_slug text,
  p_title text,
  p_sector_name text,
  p_subcat_name text,
  p_location text,
  p_employment_type text,
  p_salary_min bigint,
  p_salary_max bigint,
  p_salary_display text,
  p_experience_level text,
  p_days_until_deadline integer,
  p_days_ago_posted integer,
  p_featured boolean,
  p_summary text,
  p_responsibilities text[],
  p_requirements text[],
  p_skills text[],
  p_benefits text[],
  p_application_method text
)
returns void
language plpgsql
as $$
declare
  v_company_id uuid;
  v_sector_id uuid;
  v_subcat_id uuid;
  v_job_title_id uuid;
  v_created_ts timestamptz;
begin
  select id into v_company_id
  from public.companies
  where slug = p_company_slug
  limit 1;

  if v_company_id is null then
    return;
  end if;

  -- Never duplicate existing jobs or overwrite existing records
  if exists (
    select 1
    from public.jobs j
    where j.company_id = v_company_id
      and lower(trim(j.title)) = lower(trim(p_title))
      and lower(trim(j.location)) = lower(trim(p_location))
  ) then
    return;
  end if;

  select id into v_sector_id
  from public.sectors
  where lower(trim(name)) = lower(trim(p_sector_name))
  limit 1;

  if v_sector_id is not null then
    select id into v_subcat_id
    from public.subcategories
    where sector_id = v_sector_id
      and lower(trim(name)) = lower(trim(p_subcat_name))
    limit 1;
  end if;

  if v_subcat_id is not null then
    select id into v_job_title_id
    from public.job_titles
    where subcategory_id = v_subcat_id
      and lower(trim(title)) = lower(trim(p_title))
    limit 1;
  end if;

  v_created_ts := now() - make_interval(days => greatest(0, p_days_ago_posted));

  insert into public.jobs (
    company_id,
    title,
    category,
    sector_id,
    subcategory_id,
    job_title_id,
    subcategory_name,
    is_custom_title,
    location,
    employment_type,
    salary_min_ugx,
    salary_max_ugx,
    salary_display,
    experience_level,
    deadline,
    featured,
    approval_status,
    summary,
    responsibilities,
    requirements,
    skills,
    benefits,
    application_method,
    applicants_count,
    views_count,
    is_sample,
    created_at,
    updated_at
  )
  values (
    v_company_id,
    p_title,
    p_sector_name,
    v_sector_id,
    v_subcat_id,
    v_job_title_id,
    p_subcat_name,
    (v_job_title_id is null),
    p_location,
    p_employment_type,
    p_salary_min,
    p_salary_max,
    p_salary_display,
    p_experience_level,
    (current_date + make_interval(days => greatest(7, p_days_until_deadline)))::date,
    p_featured,
    'approved',
    p_summary,
    p_responsibilities,
    p_requirements,
    p_skills,
    p_benefits,
    p_application_method,
    0,
    0,
    true,
    v_created_ts,
    v_created_ts
  );
end;
$$;

do $$
begin
  -- Sample Fictional Ugandan Employers (marked is_sample = true, verification_status = 'pending')
  perform public._seed_sample_company(
    'Crested Peak Digital Ltd',
    'crested-peak-digital-sample',
    'Film, Media & Entertainment',
    'Kampala',
    '15–40 employees',
    2021,
    'demo-crestedpeak@example.ug',
    '+256 392 100 201',
    '#00182D',
    'Sample employer profile representing a Kampala-based performance marketing and digital storytelling studio serving growing Ugandan consumer brands.',
    'Helping local enterprises build measurable digital presence across East Africa.',
    array['Monthly data & airtime stipend', 'Hybrid work flexibility', 'Medical insurance cover']
  );

  perform public._seed_sample_company(
    'Kidepo Systems Uganda Ltd',
    'kidepo-systems-uganda-sample',
    'Technology & IT',
    'Kampala',
    '25–60 employees',
    2020,
    'demo-kideposystems@example.ug',
    '+256 392 100 202',
    '#032542',
    'Sample employer profile representing a Kampala software engineering and enterprise analytics firm building cloud and mobile-money tools.',
    'Engineering dependable software infrastructure for East African businesses.',
    array['Comprehensive health insurance', 'Annual learning & certification budget', 'Flexible hybrid hours']
  );

  perform public._seed_sample_company(
    'Victoria Shores Logistics & Supply Ltd',
    'victoria-shores-logistics-sample',
    'Transport & Logistics',
    'Entebbe',
    '40–100 employees',
    2018,
    'demo-victoriashores@example.ug',
    '+256 392 100 203',
    '#047857',
    'Sample employer profile representing a lake-corridor freight, warehousing, and last-mile distribution operator linking Entebbe and Kampala.',
    'Delivering safe, punctual commercial freight across Uganda.',
    array['NSSF employer contribution', 'Medical cover', 'Meal & transport allowance']
  );

  perform public._seed_sample_company(
    'Nakasero Talent & Advisory Group',
    'nakasero-talent-advisory-sample',
    'Finance & Accounting',
    'Kampala',
    '10–30 employees',
    2019,
    'demo-nakaseroadvisory@example.ug',
    '+256 392 100 204',
    '#102A43',
    'Sample employer profile representing a Kampala business operations, human capital, and corporate administration consultancy.',
    'Supporting growing organizations with compliant HR and operational systems.',
    array['Medical cover', 'Paid annual leave', 'Professional development sponsorship']
  );

  perform public._seed_sample_company(
    'Wakiso Creative Hub Ltd',
    'wakiso-creative-hub-sample',
    'Film, Media & Entertainment',
    'Wakiso',
    '10–25 employees',
    2022,
    'demo-wakisocreative@example.ug',
    '+256 392 100 205',
    '#0F3D5E',
    'Sample employer profile representing a Wakiso commercial print, packaging, and brand design studio.',
    'Crafting memorable visual identities for Ugandan products and SMEs.',
    array['Creative workstation equipment', 'Transport stipend', 'Performance bonuses']
  );

  perform public._seed_sample_company(
    'EastGate Commercial Distributors Ltd',
    'eastgate-commercial-distributors-sample',
    'Retail & E-commerce',
    'Kampala',
    '60–150 employees',
    2017,
    'demo-eastgatedist@example.ug',
    '+256 392 100 206',
    '#065F46',
    'Sample employer profile representing a regional FMCG wholesale and retail customer operations network across Kampala and Mukono.',
    'Connecting essential household goods with retailers across Central Uganda.',
    array['Sales commission incentives', 'Medical insurance', 'Airtime & field transport allowance']
  );

  perform public._seed_sample_company(
    'Source of the Nile Agro-Industrial Co.',
    'source-nile-agro-sample',
    'Manufacturing & Production',
    'Jinja',
    '80–200 employees',
    2016,
    'demo-nileagro@example.ug',
    '+256 392 100 207',
    '#1E3A5F',
    'Sample employer profile representing a Jinja food processing and agricultural value-addition plant.',
    'Transforming Ugandan harvests into export-ready packaged goods.',
    array['Factory staff meals', 'Medical insurance', 'Annual performance bonus']
  );

  perform public._seed_sample_company(
    'Ankole Ridge Builders & Infrastructure Ltd',
    'ankole-ridge-builders-sample',
    'Construction & Skilled Trades',
    'Mbarara',
    '50–120 employees',
    2015,
    'demo-ankoleridge@example.ug',
    '+256 392 100 208',
    '#00182D',
    'Sample employer profile representing a Western Uganda civil works, road drainage, and commercial building contractor.',
    'Constructing resilient roads, water systems, and civic buildings across Western Uganda.',
    array['Site accommodation & upkeep', 'Occupational safety cover', 'Project completion bonus']
  );

  perform public._seed_sample_company(
    'Lakeview Peninsula Hotel & Suites',
    'lakeview-peninsula-hotel-sample',
    'Hospitality & Tourism',
    'Entebbe',
    '35–80 employees',
    2019,
    'demo-lakeviewhotel@example.ug',
    '+256 392 100 209',
    '#047857',
    'Sample employer profile representing a lakeside boutique hotel welcoming business and international travelers near Entebbe.',
    'Delivering warm Ugandan hospitality and seamless guest stays.',
    array['Staff duty meals', 'Service charge share', 'Medical cover']
  );

  perform public._seed_sample_company(
    'Buganda Power & Solar Solutions Ltd',
    'buganda-power-solar-sample',
    'Energy & Environment',
    'Wakiso',
    '20–50 employees',
    2020,
    'demo-bugandapower@example.ug',
    '+256 392 100 210',
    '#032542',
    'Sample employer profile representing an off-grid solar PV, commercial backup power, and electrical installation company in Wakiso.',
    'Expanding clean, reliable electricity to homes and businesses across Uganda.',
    array['Full PPE & insulated toolkits', 'Field allowance', 'Medical & accident cover']
  );

  -- 1. Digital Marketing Executive – Kampala
  perform public._seed_sample_job(
    'crested-peak-digital-sample',
    'Digital Marketing Executive',
    'Retail & E-commerce',
    'Online Store Management',
    'Kampala',
    'Full-time',
    1800000,
    3000000,
    'UGX 1.8M – 3M / mo',
    '2–4 years',
    28,
    2,
    false,
    'Plan, launch, and optimize measurable digital acquisition campaigns across search, social, and email channels for Ugandan retail and e-commerce clients.',
    array[
      'Manage paid search (Google Ads) and Meta campaigns targeting Kampala and upcountry buyers',
      'Audit landing pages and conversion funnels to reduce cost per qualified lead',
      'Build weekly performance dashboards tracking ROAS, CTR, and customer acquisition cost',
      'Coordinate with content designers and copywriters on campaign creatives and seasonal promos'
    ],
    array[
      'Bachelor’s degree in Marketing, Business Administration, Communications, or related field',
      '2+ years hands-on experience managing Google Ads, Meta Business Suite, and Google Analytics',
      'Strong understanding of Ugandan mobile-first consumer behavior and e-commerce funnels',
      'Excellent analytical reporting and written English skills'
    ],
    array['Google Ads', 'SEO & SEM', 'Meta Business Suite', 'Google Analytics', 'Email Marketing'],
    array['Monthly data & airtime stipend', 'Hybrid work flexibility', 'Medical insurance cover'],
    'Apply online via JobConnect256 (CV + optional cover letter)'
  );

  -- 2. Software Developer – Kampala
  perform public._seed_sample_job(
    'kidepo-systems-uganda-sample',
    'Software Developer',
    'Technology & IT',
    'Software Development',
    'Kampala',
    'Full-time',
    3500000,
    6500000,
    'UGX 3.5M – 6.5M / mo',
    '2–5 years',
    35,
    1,
    true,
    'Design, build, and maintain reliable web applications and payment-integrated APIs serving enterprise clients across Uganda and East Africa.',
    array[
      'Develop modular frontend interfaces in React/TypeScript and resilient backend APIs in Node.js',
      'Design PostgreSQL schemas, queries, and automated tests for production services',
      'Integrate local payment rails and third-party webhooks with strong security validation',
      'Participate in peer code reviews, sprint planning, and production observability'
    ],
    array[
      'Bachelor’s degree in Computer Science, Software Engineering, or equivalent practical experience',
      '2–5 years production experience with TypeScript, React, Node.js, and relational SQL databases',
      'Familiarity with REST API security, Git workflows, and cloud deployments',
      'Ability to collaborate clearly with product and QA engineers in Kampala'
    ],
    array['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'REST APIs'],
    array['Comprehensive health insurance', 'Annual learning & certification budget', 'Flexible hybrid hours'],
    'Apply online via JobConnect256 (CV + portfolio or GitHub link in cover letter)'
  );

  -- 3. Accountant – Entebbe
  perform public._seed_sample_job(
    'victoria-shores-logistics-sample',
    'Accountant',
    'Finance & Accounting',
    'Accounting',
    'Entebbe',
    'Full-time',
    2200000,
    3800000,
    'UGX 2.2M – 3.8M / mo',
    '3–5 years',
    30,
    3,
    true,
    'Oversee general ledger accounting, statutory tax compliance, and monthly financial reporting for our Entebbe freight and warehousing operations.',
    array[
      'Prepare monthly management accounts, cash-flow statements, and variance analyses',
      'Manage URA EFRIS invoicing, VAT, PAYE, withholding tax, and monthly NSSF remittances',
      'Perform weekly bank reconciliations and monitor customer receivables aging',
      'Coordinate external annual audits and maintain audit-ready supporting schedules'
    ],
    array[
      'Bachelor’s degree in Accounting, Finance, or Commerce; CPA(U) or ACCA Level 2+ required',
      'At least 3 years accounting experience in logistics, manufacturing, or commercial enterprise',
      'Hands-on proficiency with QuickBooks/Tally, URA EFRIS portal, and Microsoft Excel',
      'High integrity and attention to statutory filing deadlines'
    ],
    array['IFRS Reporting', 'URA EFRIS & Tax Compliance', 'QuickBooks', 'Bank Reconciliation', 'Payroll & NSSF'],
    array['NSSF employer contribution', 'Medical cover', 'Meal & transport allowance'],
    'Apply online via JobConnect256 (CV required)'
  );

  -- 4. Human Resource Officer – Kampala
  perform public._seed_sample_job(
    'nakasero-talent-advisory-sample',
    'Human Resource Officer',
    'Finance & Accounting',
    'Payroll Administration',
    'Kampala',
    'Full-time',
    1800000,
    3200000,
    'UGX 1.8M – 3.2M / mo',
    '2–4 years',
    25,
    4,
    false,
    'Coordinate full-cycle recruitment, employee relations, statutory HR compliance, and monthly payroll inputs across Kampala client teams.',
    array[
      'Manage job postings, candidate shortlisting, structured interviews, and reference checks',
      'Draft employment contracts and maintain accurate personnel files compliant with Uganda labor law',
      'Compile monthly attendance, leave, and payroll adjustments for finance processing',
      'Facilitate onboarding, probation reviews, and annual performance appraisal cycles'
    ],
    array[
      'Bachelor’s degree in Human Resource Management, Industrial Psychology, or Business Administration',
      '2–4 years practical HR generalist experience in Uganda',
      'Sound working knowledge of the Uganda Employment Act, NSSF, and PAYE requirements',
      'Strong interpersonal discretion and conflict-resolution judgment'
    ],
    array['Uganda Employment Act', 'Recruitment & Onboarding', 'Payroll & NSSF Administration', 'Performance Management', 'HRIS'],
    array['Medical cover', 'Paid annual leave', 'Professional development sponsorship'],
    'Apply online via JobConnect256 (CV + optional cover letter)'
  );

  -- 5. Graphic Designer – Wakiso
  perform public._seed_sample_job(
    'wakiso-creative-hub-sample',
    'Graphic Designer',
    'Film, Media & Entertainment',
    'Content Creation',
    'Wakiso',
    'Full-time',
    1200000,
    2200000,
    'UGX 1.2M – 2.2M / mo',
    '1–3 years',
    26,
    5,
    false,
    'Produce clean visual brand identities, product packaging layouts, social media graphics, and print-ready collateral for SME clients across Wakiso and Kampala.',
    array[
      'Design logos, brand style guides, brochures, banners, and retail product packaging',
      'Prepare accurate CMYK print-ready files and liaise with commercial offset/digital printers',
      'Create high-clarity social campaign graphics aligned with client brand guidelines',
      'Iterate thoughtfully on client feedback while meeting studio turnaround schedules'
    ],
    array[
      'Diploma or Bachelor’s degree in Graphic Design, Fine Art, Multimedia, or related discipline',
      '1–3 years agency or studio experience with a verifiable portfolio of print and digital work',
      'Proficiency in Adobe Illustrator, Adobe Photoshop, InDesign, and Figma',
      'Strong sense of typography, layout hierarchy, and color accuracy'
    ],
    array['Adobe Illustrator', 'Adobe Photoshop', 'Figma', 'Brand Identity Design', 'Print Production'],
    array['Creative workstation equipment', 'Transport stipend', 'Performance bonuses'],
    'Apply online via JobConnect256 (CV + portfolio link in cover letter)'
  );

  -- 6. Sales Representative – Kampala
  perform public._seed_sample_job(
    'eastgate-commercial-distributors-sample',
    'Sales Representative',
    'Retail & E-commerce',
    'Sales & Merchandising',
    'Kampala',
    'Full-time',
    900000,
    1800000,
    'UGX 900K – 1.8M / mo',
    '1–3 years',
    21,
    2,
    false,
    'Drive territory revenue growth across Kampala retail outlets, supermarkets, and wholesale stockists through proactive account visits and order fulfillment.',
    array[
      'Visit assigned Kampala retail and wholesale outlets daily to secure product orders',
      'Onboard new merchant accounts and introduce seasonal product SKUs',
      'Monitor in-store shelf visibility, pricing compliance, and competitor activity',
      'Submit daily sales call logs, collection reconciliations, and weekly pipeline forecasts'
    ],
    array[
      'Diploma or Bachelor’s degree in Sales, Marketing, Business, or related field',
      '1+ year field sales experience in FMCG, telecom distribution, or B2B wholesale',
      'Fluency in English and Luganda; confident negotiation and relationship-building skills',
      'Self-motivated and comfortable meeting monthly sales targets'
    ],
    array['B2B Field Sales', 'Account Management', 'Negotiation', 'Territory Planning', 'Sales Reporting'],
    array['Sales commission incentives', 'Medical insurance', 'Airtime & field transport allowance'],
    'Apply online via JobConnect256 (CV required)'
  );

  -- 7. Customer Service Representative – Mukono
  perform public._seed_sample_job(
    'eastgate-commercial-distributors-sample',
    'Customer Service Representative',
    'Retail & E-commerce',
    'Customer Relations',
    'Mukono',
    'Full-time',
    850000,
    1400000,
    'UGX 850K – 1.4M / mo',
    '1–2 years',
    24,
    3,
    false,
    'Serve as the primary frontline contact at our Mukono distribution desk, resolving customer inquiries, order tracking requests, and after-sales feedback.',
    array[
      'Handle walk-in, phone, and WhatsApp Business inquiries from merchants and retail buyers',
      'Log service tickets accurately in the CRM and coordinate timely dispatch updates',
      'Resolve delivery discrepancies and product return requests professionally',
      'Compile weekly customer feedback summaries for operations improvement'
    ],
    array[
      'Diploma or Bachelor’s degree in Business Administration, Communications, or Hospitality',
      '1–2 years experience in customer care, call center support, or front-desk service',
      'Clear verbal and written English plus conversational Luganda',
      'Calm problem-solving demeanor and computer literacy (Excel, CRM tools)'
    ],
    array['Client Support', 'CRM Ticketing', 'Active Listening', 'Complaint Resolution', 'Luganda & English Communication'],
    array['Medical insurance', 'Paid annual leave', 'Airtime & shift meal stipend'],
    'Apply online via JobConnect256 (CV required)'
  );

  -- 8. Social Media Manager – Kampala
  perform public._seed_sample_job(
    'crested-peak-digital-sample',
    'Social Media Manager',
    'Film, Media & Entertainment',
    'Content Creation',
    'Kampala',
    'Full-time',
    1500000,
    2600000,
    'UGX 1.5M – 2.6M / mo',
    '2–4 years',
    29,
    4,
    false,
    'Lead content calendars, community engagement, creator collaborations, and paid social growth across Instagram, TikTok, X, and LinkedIn for Ugandan brands.',
    array[
      'Develop monthly editorial calendars, captions, and short-form video concepts',
      'Publish scheduled posts and actively engage followers across client channels',
      'Manage micro-influencer partnerships and track campaign reach and engagement rates',
      'Deliver monthly analytics decks highlighting audience growth and top-performing formats'
    ],
    array[
      'Bachelor’s degree or Diploma in Mass Communication, Digital Media, Marketing, or related field',
      '2+ years managing active brand social accounts with measurable engagement growth',
      'Strong mobile video editing skills (CapCut/Premiere) and sharp Ugandan cultural awareness',
      'Impeccable English copywriting and proofreading skills'
    ],
    array['Community Management', 'Short-Form Video', 'Content Calendars', 'Paid Social Campaigns', 'Audience Analytics'],
    array['Monthly data & airtime stipend', 'Hybrid work flexibility', 'Medical insurance cover'],
    'Apply online via JobConnect256 (CV + links to managed pages optional)'
  );

  -- 9. Procurement Officer – Jinja
  perform public._seed_sample_job(
    'source-nile-agro-sample',
    'Procurement Officer',
    'Transport & Logistics',
    'Supply Chain Management',
    'Jinja',
    'Full-time',
    2000000,
    3500000,
    'UGX 2M – 3.5M / mo',
    '3–5 years',
    32,
    6,
    false,
    'Manage vendor sourcing, competitive RFQs, local and regional purchasing, and supplier performance for our Jinja agro-processing plant.',
    array[
      'Solicit quotations, evaluate supplier bids, and negotiate cost-effective supply terms',
      'Issue purchase orders and track lead times to prevent factory input stockouts',
      'Verify delivery notes, quality certificates, and supplier invoices before payment approval',
      'Maintain an approved vendor register and conduct quarterly supplier reviews'
    ],
    array[
      'Bachelor’s degree in Procurement & Supply Chain Management, Logistics, or Business Administration',
      'CIPS certification (Level 4+) is a strong advantage',
      '3+ years industrial or manufacturing procurement experience in Uganda',
      'Strong negotiation ethics, ERP literacy, and contract documentation rigor'
    ],
    array['Vendor Sourcing', 'PPDA & Tender Compliance', 'Contract Negotiation', 'Inventory Control', 'ERP Procurement'],
    array['Factory staff meals', 'Medical insurance', 'Annual performance bonus'],
    'Apply online via JobConnect256 (CV required)'
  );

  -- 10. Administrative Assistant – Kampala
  perform public._seed_sample_job(
    'nakasero-talent-advisory-sample',
    'Administrative Assistant',
    'NGOs & Social Development',
    'Project Management',
    'Kampala',
    'Full-time',
    1000000,
    1700000,
    'UGX 1M – 1.7M / mo',
    '1–3 years',
    20,
    5,
    false,
    'Provide reliable front-office coordination, executive scheduling, records filing, and meeting logistics at our Nakasero advisory office in Kampala.',
    array[
      'Manage reception, incoming phone calls, visitor hospitality, and courier dispatches',
      'Coordinate meeting room bookings, take clear minutes, and track action items',
      'Maintain digital and physical filing systems and monitor office stationery supplies',
      'Assist project consultants with travel bookings and workshop logistics'
    ],
    array[
      'Bachelor’s degree or Diploma in Secretarial Studies, Business Administration, or Social Sciences',
      '1–3 years administrative support experience in a corporate, NGO, or consultancy setting',
      'Proficiency in Microsoft Word, Excel, PowerPoint, and Google Workspace',
      'Organized, punctual, and courteous communication style'
    ],
    array['Office Administration', 'Executive Scheduling', 'Microsoft Office & Google Workspace', 'Records Management', 'Travel & Logistics Coordination'],
    array['Medical cover', 'Paid annual leave', 'Lunch & transport support'],
    'Apply online via JobConnect256 (CV required)'
  );

  -- 11. Civil Engineer – Mbarara
  perform public._seed_sample_job(
    'ankole-ridge-builders-sample',
    'Civil Engineer',
    'Construction & Skilled Trades',
    'Civil Construction',
    'Mbarara',
    'Contract',
    3200000,
    5800000,
    'UGX 3.2M – 5.8M / mo',
    '3–6 years',
    40,
    2,
    true,
    'Supervise roadworks, drainage structures, and institutional building construction across Mbarara and neighboring Western Uganda project sites.',
    array[
      'Interpret structural and civil drawings and guide daily site execution by foremen and artisans',
      'Inspect concrete mixes, steel reinforcement, and compaction tests for specification compliance',
      'Track daily site progress, prepare measurement sheets, and verify subcontractor valuations',
      'Enforce strict site health, safety, and environmental standards for all field crews'
    ],
    array[
      'Bachelor of Science in Civil Engineering; UIPE membership or ERB registration preferred',
      '3–6 years site supervision experience on roads, drainage, or commercial building works',
      'Proficiency in AutoCAD, Civil 3D, Microsoft Project, and BOQ quantification',
      'Willingness to be based in Mbarara with travel across Western Region sites'
    ],
    array['AutoCAD & Civil 3D', 'Structural Supervision', 'BOQ & Cost Estimation', 'Quality Assurance', 'Site Health & Safety'],
    array['Site accommodation & upkeep', 'Occupational safety cover', 'Project completion bonus'],
    'Apply online via JobConnect256 (CV + practicing credentials)'
  );

  -- 12. Data Analyst – Kampala
  perform public._seed_sample_job(
    'kidepo-systems-uganda-sample',
    'Data Analyst',
    'Technology & IT',
    'Data Science',
    'Kampala',
    'Full-time',
    2800000,
    5000000,
    'UGX 2.8M – 5M / mo',
    '2–4 years',
    33,
    3,
    true,
    'Transform operational, financial, and customer transaction datasets into clear executive dashboards and actionable insights for Ugandan partner teams.',
    array[
      'Write optimized SQL queries to extract, clean, and reconcile multi-source operational data',
      'Build interactive Power BI and Tableau dashboards for commercial and operations leaders',
      'Analyze customer retention, transaction cohorts, and regional demand trends',
      'Document metric definitions and automate recurring weekly reporting pipelines'
    ],
    array[
      'Bachelor’s degree in Statistics, Quantitative Economics, Computer Science, or Mathematics',
      '2–4 years experience in business intelligence or quantitative data analysis',
      'Strong proficiency in SQL, Power BI (or Tableau), Excel, and Python or R',
      'Ability to translate complex metrics into plain business recommendations'
    ],
    array['SQL', 'Power BI / Tableau', 'Python or R', 'Excel Financial Modeling', 'Statistical Analysis'],
    array['Comprehensive health insurance', 'Annual learning & certification budget', 'Flexible hybrid hours'],
    'Apply online via JobConnect256 (CV required)'
  );

  -- 13. Hotel Receptionist – Entebbe
  perform public._seed_sample_job(
    'lakeview-peninsula-hotel-sample',
    'Hotel Receptionist',
    'Hospitality & Tourism',
    'Guest Relations',
    'Entebbe',
    'Full-time',
    750000,
    1300000,
    'UGX 750K – 1.3M / mo',
    '1–2 years',
    22,
    6,
    false,
    'Welcome domestic and international guests at our Entebbe front desk, manage room check-ins and airport shuttle bookings, and ensure memorable stays.',
    array[
      'Greet arriving guests warmly, verify reservations, and complete smooth check-in/check-out',
      'Handle room billing via cash, POS card terminals, and mobile money accurately',
      'Coordinate Entebbe airport pickups, housekeeping readiness, and guest concierge requests',
      'Maintain shift handover logs and respond promptly to booking inquiries by phone and email'
    ],
    array[
      'Certificate or Diploma in Hotel Management, Tourism, or Hospitality Operations',
      '1+ year front-office receptionist experience in a reputable hotel or lodge',
      'Excellent spoken English and courteous guest-service etiquette',
      'Familiarity with hotel property management systems and shift flexibility'
    ],
    array['Front Desk Operations', 'Hotel PMS Software', 'Guest Check-In & Concierge', 'Cash & Card Billing', 'Multilingual Hospitality'],
    array['Staff duty meals', 'Service charge share', 'Medical cover'],
    'Apply online via JobConnect256 (CV required)'
  );

  -- 14. Electrical Technician – Wakiso
  perform public._seed_sample_job(
    'buganda-power-solar-sample',
    'Electrical Technician',
    'Energy & Environment',
    'Solar Energy',
    'Wakiso',
    'Full-time',
    1100000,
    2000000,
    'UGX 1.1M – 2M / mo',
    '2–4 years',
    27,
    4,
    false,
    'Install, wire, commission, and troubleshoot solar PV backup systems, inverters, and commercial electrical panels across Wakiso and Greater Kampala.',
    array[
      'Install rooftop solar arrays, hybrid inverters, lithium battery banks, and distribution boards',
      'Perform single-phase and three-phase wiring, earthing, and surge protection installations',
      'Diagnose electrical faults on existing client installations and complete preventive maintenance',
      'Prepare clean site inspection checklists and educate clients on safe system operation'
    ],
    array[
      'National Diploma or Craft Certificate in Electrical Installation / Solar PV Technology',
      'ERA installation permit (Class D/C) or equivalent verifiable field certification',
      '2–4 years practical wiring and solar inverter commissioning experience',
      'Strong adherence to lockout/tagout and height safety procedures'
    ],
    array['Three-Phase Wiring', 'Solar PV & Inverter Installation', 'Fault Diagnostics', 'ERA Safety Compliance', 'Preventive Maintenance'],
    array['Full PPE & insulated toolkits', 'Field allowance', 'Medical & accident cover'],
    'Apply online via JobConnect256 (CV required)'
  );

  -- 15. Delivery Driver – Kampala
  perform public._seed_sample_job(
    'victoria-shores-logistics-sample',
    'Delivery Driver',
    'Transport & Logistics',
    'Commercial Driving',
    'Kampala',
    'Full-time',
    700000,
    1200000,
    'UGX 700K – 1.2M / mo',
    '2+ years',
    19,
    1,
    false,
    'Safely transport commercial parcels and wholesale stock across Kampala business districts with timely proof-of-delivery capture and vehicle care.',
    array[
      'Load, verify, and deliver customer consignments across Kampala, Kira, and Entebbe road corridors',
      'Obtain signed delivery notes and digital proof of delivery at every drop-off point',
      'Conduct daily pre-trip vehicle safety inspections (tyres, oil, brakes, lights) and log mileage',
      'Comply fully with Uganda traffic regulations and maintain clean vehicle condition'
    ],
    array[
      'Valid Ugandan Driving Permit (Classes B and CM/DL) with a clean driving record',
      '2+ years commercial van or light-truck driving experience within Kampala',
      'Thorough knowledge of Kampala streets, industrial areas, and bypass routes',
      'Basic smartphone proficiency, punctuality, and strong customer courtesy'
    ],
    array['Valid Class B/CM/DL Permit', 'Kampala Route Navigation', 'Safe Cargo Handling', 'Electronic Proof of Delivery', 'Basic Vehicle Checks'],
    array['NSSF employer contribution', 'Medical cover', 'Meal & transport allowance'],
    'Apply online via JobConnect256 (CV + driving permit details)'
  );
end $$;

drop function if exists public._seed_sample_company(text, text, text, text, text, integer, text, text, text, text, text, text[]);
drop function if exists public._seed_sample_job(text, text, text, text, text, text, bigint, bigint, text, text, integer, integer, boolean, text, text[], text[], text[], text[], text);

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
