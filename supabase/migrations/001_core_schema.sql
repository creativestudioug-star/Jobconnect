-- JobConnect Migration 001: Core Recruitment Schema & Security Triggers
-- Run this first in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  phone text not null default '',
  role text not null default 'job_seeker' check (role in ('job_seeker', 'employer', 'admin')),
  status text not null default 'active' check (status in ('active', 'pending', 'suspended')),
  location text not null default 'Kampala',
  avatar_url text,
  avatar_storage_path text,
  headline text not null default '',
  bio text not null default '',
  preferred_category text not null default 'Engineering & IT',
  years_experience integer not null default 0 check (years_experience >= 0 and years_experience <= 60),
  open_to_recruiters boolean not null default true,
  cv_file_name text,
  cv_file_size text,
  cv_storage_path text,
  cv_updated_at timestamptz,
  email_alerts_enabled boolean not null default true,
  weekly_digest_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Helper: verify active admin role without recursion
create or replace function public.is_jobconnect_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and status = 'active'
  );
$$;

-- 2. Companies
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 140),
  slug text not null unique,
  industry text not null,
  location text not null,
  size text not null default '10–50 employees',
  founded_year integer not null default 2022 check (founded_year between 1900 and 2100),
  website text not null default '',
  email text not null,
  phone text not null default '',
  ursb_number text not null default 'URSB-PENDING',
  verification_status text not null default 'pending' check (verification_status in ('verified', 'pending', 'rejected')),
  logo_key text not null default 'generic',
  logo_url text,
  logo_storage_path text,
  brand_color text not null default '#102A43',
  summary text not null default '',
  mission text not null default '',
  benefits text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_companies_owner on public.companies (owner_user_id);

drop trigger if exists trg_companies_updated_at on public.companies;
create trigger trg_companies_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();

-- 3. Jobs
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 160),
  category text not null,
  location text not null,
  employment_type text not null check (employment_type in ('Full-time', 'Part-time', 'Contract', 'Internship', 'Remote')),
  salary_min_ugx bigint not null check (salary_min_ugx > 0),
  salary_max_ugx bigint not null check (salary_max_ugx >= salary_min_ugx),
  salary_display text not null,
  experience_level text not null,
  deadline date not null,
  featured boolean not null default false,
  approval_status text not null default 'pending' check (approval_status in ('approved', 'pending', 'paused', 'closed', 'rejected')),
  summary text not null check (char_length(trim(summary)) >= 20),
  responsibilities text[] not null default '{}',
  requirements text[] not null default '{}',
  benefits text[] not null default '{}',
  applicants_count integer not null default 0 check (applicants_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_jobs_company_status on public.jobs (company_id, approval_status);
create index if not exists idx_jobs_public_listing on public.jobs (approval_status, featured desc, created_at desc);

drop trigger if exists trg_jobs_updated_at on public.jobs;
create trigger trg_jobs_updated_at
  before update on public.jobs
  for each row execute function public.set_updated_at();

-- 4. Job Applications
create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  seeker_id uuid not null references public.profiles(id) on delete cascade,
  seeker_name text not null,
  seeker_email text not null,
  seeker_phone text not null default '',
  seeker_headline text not null default '',
  seeker_location text not null default '',
  seeker_skills text[] not null default '{}',
  cv_file_name text not null,
  cv_storage_path text,
  cover_note text not null check (char_length(trim(cover_note)) >= 20),
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'shortlisted', 'interview', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint job_applications_unique_per_seeker unique (job_id, seeker_id)
);

create index if not exists idx_job_applications_job on public.job_applications (job_id, status);
create index if not exists idx_job_applications_seeker on public.job_applications (seeker_id, created_at desc);

drop trigger if exists trg_job_applications_updated_at on public.job_applications;
create trigger trg_job_applications_updated_at
  before update on public.job_applications
  for each row execute function public.set_updated_at();

-- 5. Saved Jobs
create table if not exists public.saved_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint saved_jobs_unique_pair unique (user_id, job_id)
);

create index if not exists idx_saved_jobs_user on public.saved_jobs (user_id, created_at desc);

-- 6. Education
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  degree text not null check (char_length(trim(degree)) >= 2),
  institution text not null check (char_length(trim(institution)) >= 2),
  graduation_year text not null check (char_length(trim(graduation_year)) >= 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_education_user on public.education (user_id, created_at desc);

drop trigger if exists trg_education_updated_at on public.education;
create trigger trg_education_updated_at
  before update on public.education
  for each row execute function public.set_updated_at();

-- 7. Experience
create table if not exists public.experience (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  company text not null check (char_length(trim(company)) >= 2),
  period text not null check (char_length(trim(period)) >= 2),
  summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_experience_user on public.experience (user_id, created_at desc);

drop trigger if exists trg_experience_updated_at on public.experience;
create trigger trg_experience_updated_at
  before update on public.experience
  for each row execute function public.set_updated_at();

-- 8. Skills
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  constraint skills_unique_per_user unique (user_id, name)
);

create index if not exists idx_skills_user on public.skills (user_id);

-- 9. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'system' check (type in ('application', 'verification', 'job_alert', 'system')),
  read boolean not null default false,
  link_path text,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications (user_id, read, created_at desc);

-- 10. Supporting Platform Operations Tables (Job Alerts, Reports, Subscriptions, Invoices)
create table if not exists public.job_alerts (
  id uuid primary key default gen_random_uuid(),
  seeker_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  keyword text not null,
  location text not null,
  category text not null,
  frequency text not null default 'Daily' check (frequency in ('Daily', 'Weekly')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_job_alerts_seeker on public.job_alerts (seeker_id, created_at desc);

create table if not exists public.reported_jobs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  job_title text not null,
  company_name text not null,
  reported_by_user_id uuid references public.profiles(id) on delete set null,
  reported_by_email text not null,
  reason text not null,
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.employer_subscriptions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null unique references public.companies(id) on delete cascade,
  company_name text not null,
  plan text not null default 'Starter' check (plan in ('Starter', 'Growth', 'Enterprise')),
  monthly_fee_ugx bigint not null default 0 check (monthly_fee_ugx >= 0),
  job_slots_limit integer not null default 2 check (job_slots_limit > 0),
  job_slots_used integer not null default 0 check (job_slots_used >= 0),
  status text not null default 'trial' check (status in ('active', 'trial', 'past_due')),
  renewal_date date not null default (current_date + interval '30 days')::date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_employer_subscriptions_updated_at on public.employer_subscriptions;
create trigger trg_employer_subscriptions_updated_at
  before update on public.employer_subscriptions
  for each row execute function public.set_updated_at();

create table if not exists public.billing_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  company_id uuid not null references public.companies(id) on delete cascade,
  company_name text not null,
  plan text not null check (plan in ('Starter', 'Growth', 'Enterprise')),
  amount_ugx bigint not null check (amount_ugx >= 0),
  payment_channel text not null check (payment_channel in ('MTN MoMo Business', 'Airtel Money', 'Bank EFT (Stanbic)')),
  status text not null default 'pending_verification' check (status in ('paid', 'pending_verification', 'overdue')),
  issued_at date not null default current_date,
  due_date date not null default (current_date + interval '14 days')::date,
  created_at timestamptz not null default now()
);

-- SECURITY TRIGGERS --

-- A. Automatically provision profile (and initial employer company) on auth.users signup.
--    NEVER permits self-assignment of the 'admin' role from signup metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
  user_full_name text;
  user_phone text;
  user_location text;
  user_category text;
  company_name text;
  company_ursb text;
  company_industry text;
  company_slug text;
  created_company_id uuid;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'job_seeker');
  if requested_role = 'employer' then
    safe_role := 'employer';
  else
    safe_role := 'job_seeker';
  end if;

  user_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
  user_phone := coalesce(new.raw_user_meta_data ->> 'phone', '');
  user_location := coalesce(nullif(trim(new.raw_user_meta_data ->> 'location'), ''), 'Kampala');
  user_category := coalesce(nullif(trim(new.raw_user_meta_data ->> 'preferred_category'), ''), 'Engineering & IT');

  insert into public.profiles (
    id,
    email,
    full_name,
    phone,
    role,
    status,
    location,
    preferred_category,
    headline
  )
  values (
    new.id,
    lower(new.email),
    user_full_name,
    user_phone,
    safe_role,
    case when safe_role = 'employer' then 'pending' else 'active' end,
    user_location,
    user_category,
    case when safe_role = 'job_seeker' then user_category || ' Professional · ' || user_location else '' end
  )
  on conflict (id) do nothing;

  if safe_role = 'employer' then
    company_name := nullif(trim(new.raw_user_meta_data ->> 'company_name'), '');
    if company_name is not null then
      company_ursb := coalesce(nullif(trim(new.raw_user_meta_data ->> 'ursb_number'), ''), 'URSB-PENDING');
      company_industry := coalesce(nullif(trim(new.raw_user_meta_data ->> 'industry'), ''), 'Engineering & IT');
      company_slug := regexp_replace(lower(company_name), '[^a-z0-9]+', '-', 'g') || '-' || substr(new.id::text, 1, 6);

      insert into public.companies (
        owner_user_id,
        name,
        slug,
        industry,
        location,
        email,
        phone,
        ursb_number,
        verification_status,
        summary,
        mission,
        benefits
      )
      values (
        new.id,
        company_name,
        company_slug,
        company_industry,
        user_location,
        lower(new.email),
        user_phone,
        company_ursb,
        'pending',
        company_name || ' is a growing ' || company_industry || ' employer based in ' || user_location || ', Uganda.',
        'Building high-impact teams across Uganda.',
        array['Competitive UGX compensation', 'Medical cover', 'Professional growth']
      )
      on conflict (slug) do nothing
      returning id into created_company_id;

      if created_company_id is not null then
        insert into public.employer_subscriptions (
          company_id,
          company_name,
          plan,
          monthly_fee_ugx,
          job_slots_limit,
          job_slots_used,
          status
        )
        values (
          created_company_id,
          company_name,
          'Starter',
          0,
          2,
          0,
          'trial'
        )
        on conflict (company_id) do nothing;
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- B. Prevent non-admins from escalating their own role or reactivating a suspended account
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_jobconnect_admin() then
    new.role := old.role;
    new.status := old.status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_prevent_escalation on public.profiles;
create trigger trg_profiles_prevent_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- C. Prevent employers from marking their own company as 'verified'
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
    end if;
  elsif tg_op = 'UPDATE' then
    if auth.uid() is not null and not public.is_jobconnect_admin() then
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

drop trigger if exists trg_companies_verification_guard on public.companies;
create trigger trg_companies_verification_guard
  before insert or update on public.companies
  for each row execute function public.prevent_company_self_verification();

-- D. Ensure unverified companies cannot self-approve jobs
create or replace function public.guard_job_approval_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  comp_verified boolean;
begin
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

-- E. Maintain applicants_count and emit notifications on applications and verification
create or replace function public.handle_application_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_job_title text;
  employer_user_id uuid;
begin
  if tg_op = 'INSERT' then
    update public.jobs
    set applicants_count = applicants_count + 1
    where id = new.job_id;

    select j.title, c.owner_user_id
    into target_job_title, employer_user_id
    from public.jobs j
    join public.companies c on c.id = j.company_id
    where j.id = new.job_id;

    if employer_user_id is not null then
      insert into public.notifications (user_id, title, message, type, link_path)
      values (
        employer_user_id,
        'New Job Application',
        new.seeker_name || ' applied for ' || coalesce(target_job_title, 'your vacancy') || '.',
        'application',
        '/dashboard/employer'
      );
    end if;
  elsif tg_op = 'DELETE' then
    update public.jobs
    set applicants_count = greatest(0, applicants_count - 1)
    where id = old.job_id;
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    select j.title into target_job_title from public.jobs j where j.id = new.job_id;
    insert into public.notifications (user_id, title, message, type, link_path)
    values (
      new.seeker_id,
      'Application Status Updated',
      'Your application for ' || coalesce(target_job_title, 'a role') || ' moved to ' || replace(new.status, '_', ' ') || '.',
      'application',
      '/dashboard/seeker'
    );
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_job_applications_lifecycle on public.job_applications;
create trigger trg_job_applications_lifecycle
  after insert or update or delete on public.job_applications
  for each row execute function public.handle_application_lifecycle();
