-- JobConnect Migration 003: Row Level Security (RLS) & Storage Buckets
-- Run this third in the Supabase SQL Editor.

-- Enable RLS across all application tables
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.jobs enable row level security;
alter table public.job_applications enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.education enable row level security;
alter table public.experience enable row level security;
alter table public.skills enable row level security;
alter table public.notifications enable row level security;
alter table public.job_alerts enable row level security;
alter table public.reported_jobs enable row level security;
alter table public.employer_subscriptions enable row level security;
alter table public.billing_invoices enable row level security;
alter table public.advertisements enable row level security;
alter table public.advertisement_analytics enable row level security;

-- =========================================================================
-- 1. PROFILES POLICIES
-- =========================================================================
drop policy if exists "Users read own profile or admin reads all" on public.profiles;
create policy "Users read own profile or admin reads all"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_jobconnect_admin());

drop policy if exists "Users update own profile or admin updates all" on public.profiles;
create policy "Users update own profile or admin updates all"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_jobconnect_admin())
  with check (id = auth.uid() or public.is_jobconnect_admin());

-- =========================================================================
-- 2. COMPANIES POLICIES
-- =========================================================================
drop policy if exists "Public can read companies" on public.companies;
create policy "Public can read companies"
  on public.companies for select
  to anon, authenticated
  using (true);

drop policy if exists "Employers can create own company" on public.companies;
create policy "Employers can create own company"
  on public.companies for insert
  to authenticated
  with check (
    owner_user_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('employer', 'admin')
    )
  );

drop policy if exists "Employers update own company or admin updates all" on public.companies;
create policy "Employers update own company or admin updates all"
  on public.companies for update
  to authenticated
  using (owner_user_id = auth.uid() or public.is_jobconnect_admin())
  with check (owner_user_id = auth.uid() or public.is_jobconnect_admin());

drop policy if exists "Admins delete companies" on public.companies;
create policy "Admins delete companies"
  on public.companies for delete
  to authenticated
  using (public.is_jobconnect_admin());

-- =========================================================================
-- 3. JOBS POLICIES
-- =========================================================================
drop policy if exists "Public reads approved jobs; owners and admins read all relevant" on public.jobs;
create policy "Public reads approved jobs; owners and admins read all relevant"
  on public.jobs for select
  to anon, authenticated
  using (
    approval_status = 'approved'
    or public.is_jobconnect_admin()
    or exists (
      select 1 from public.companies c
      where c.id = jobs.company_id and c.owner_user_id = auth.uid()
    )
  );

drop policy if exists "Employers insert jobs for own company" on public.jobs;
create policy "Employers insert jobs for own company"
  on public.jobs for insert
  to authenticated
  with check (
    exists (
      select 1 from public.companies c
      where c.id = jobs.company_id and c.owner_user_id = auth.uid()
    )
    or public.is_jobconnect_admin()
  );

drop policy if exists "Employers update own company jobs or admin updates all" on public.jobs;
create policy "Employers update own company jobs or admin updates all"
  on public.jobs for update
  to authenticated
  using (
    public.is_jobconnect_admin()
    or exists (
      select 1 from public.companies c
      where c.id = jobs.company_id and c.owner_user_id = auth.uid()
    )
  )
  with check (
    public.is_jobconnect_admin()
    or exists (
      select 1 from public.companies c
      where c.id = jobs.company_id and c.owner_user_id = auth.uid()
    )
  );

drop policy if exists "Employers delete own jobs or admin deletes" on public.jobs;
create policy "Employers delete own jobs or admin deletes"
  on public.jobs for delete
  to authenticated
  using (
    public.is_jobconnect_admin()
    or exists (
      select 1 from public.companies c
      where c.id = jobs.company_id and c.owner_user_id = auth.uid()
    )
  );

-- =========================================================================
-- 4. JOB APPLICATIONS POLICIES
-- =========================================================================
drop policy if exists "Seekers read own applications; employers read for own jobs; admins read all" on public.job_applications;
create policy "Seekers read own applications; employers read for own jobs; admins read all"
  on public.job_applications for select
  to authenticated
  using (
    seeker_id = auth.uid()
    or public.is_jobconnect_admin()
    or exists (
      select 1
      from public.jobs j
      join public.companies c on c.id = j.company_id
      where j.id = job_applications.job_id and c.owner_user_id = auth.uid()
    )
  );

drop policy if exists "Job seekers submit own applications to approved jobs" on public.job_applications;
create policy "Job seekers submit own applications to approved jobs"
  on public.job_applications for insert
  to authenticated
  with check (
    seeker_id = auth.uid()
    and status = 'submitted'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'job_seeker' and p.status = 'active'
    )
    and exists (
      select 1 from public.jobs j
      where j.id = job_applications.job_id and j.approval_status = 'approved'
    )
  );

drop policy if exists "Employers update application status for own jobs or admin updates" on public.job_applications;
create policy "Employers update application status for own jobs or admin updates"
  on public.job_applications for update
  to authenticated
  using (
    public.is_jobconnect_admin()
    or exists (
      select 1
      from public.jobs j
      join public.companies c on c.id = j.company_id
      where j.id = job_applications.job_id and c.owner_user_id = auth.uid()
    )
  )
  with check (
    public.is_jobconnect_admin()
    or exists (
      select 1
      from public.jobs j
      join public.companies c on c.id = j.company_id
      where j.id = job_applications.job_id and c.owner_user_id = auth.uid()
    )
  );

-- =========================================================================
-- 5. SAVED JOBS, EDUCATION, EXPERIENCE, SKILLS, JOB ALERTS, NOTIFICATIONS
-- =========================================================================
drop policy if exists "Users manage own saved jobs" on public.saved_jobs;
create policy "Users manage own saved jobs"
  on public.saved_jobs for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage own education" on public.education;
create policy "Users manage own education"
  on public.education for all
  to authenticated
  using (user_id = auth.uid() or public.is_jobconnect_admin())
  with check (user_id = auth.uid());

drop policy if exists "Users manage own experience" on public.experience;
create policy "Users manage own experience"
  on public.experience for all
  to authenticated
  using (user_id = auth.uid() or public.is_jobconnect_admin())
  with check (user_id = auth.uid());

drop policy if exists "Users manage own skills" on public.skills;
create policy "Users manage own skills"
  on public.skills for all
  to authenticated
  using (user_id = auth.uid() or public.is_jobconnect_admin())
  with check (user_id = auth.uid());

drop policy if exists "Users manage own job alerts" on public.job_alerts;
create policy "Users manage own job alerts"
  on public.job_alerts for all
  to authenticated
  using (seeker_id = auth.uid())
  with check (seeker_id = auth.uid());

drop policy if exists "Users read and update own notifications" on public.notifications;
create policy "Users read and update own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid() or public.is_jobconnect_admin());

drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- =========================================================================
-- 6. REPORTED JOBS, SUBSCRIPTIONS, INVOICES
-- =========================================================================
drop policy if exists "Authenticated users can report jobs" on public.reported_jobs;
create policy "Authenticated users can report jobs"
  on public.reported_jobs for insert
  to authenticated
  with check (reported_by_user_id = auth.uid());

drop policy if exists "Admins manage reported jobs" on public.reported_jobs;
create policy "Admins manage reported jobs"
  on public.reported_jobs for all
  to authenticated
  using (public.is_jobconnect_admin())
  with check (public.is_jobconnect_admin());

drop policy if exists "Employers view own subscription; admins manage all" on public.employer_subscriptions;
create policy "Employers view own subscription; admins manage all"
  on public.employer_subscriptions for select
  to authenticated
  using (
    public.is_jobconnect_admin()
    or exists (
      select 1 from public.companies c
      where c.id = employer_subscriptions.company_id and c.owner_user_id = auth.uid()
    )
  );

drop policy if exists "Admins manage employer subscriptions" on public.employer_subscriptions;
create policy "Admins manage employer subscriptions"
  on public.employer_subscriptions for all
  to authenticated
  using (public.is_jobconnect_admin())
  with check (public.is_jobconnect_admin());

drop policy if exists "Employers view own invoices; admins manage all" on public.billing_invoices;
create policy "Employers view own invoices; admins manage all"
  on public.billing_invoices for select
  to authenticated
  using (
    public.is_jobconnect_admin()
    or exists (
      select 1 from public.companies c
      where c.id = billing_invoices.company_id and c.owner_user_id = auth.uid()
    )
  );

drop policy if exists "Admins manage billing invoices" on public.billing_invoices;
create policy "Admins manage billing invoices"
  on public.billing_invoices for all
  to authenticated
  using (public.is_jobconnect_admin())
  with check (public.is_jobconnect_admin());

-- =========================================================================
-- 7. ADVERTISEMENTS & ANALYTICS POLICIES
-- =========================================================================
drop policy if exists "Public reads only active scheduled advertisements" on public.advertisements;
create policy "Public reads only active scheduled advertisements"
  on public.advertisements for select
  to anon, authenticated
  using (
    status = 'active'
    and starts_at <= now()
    and expires_at > now()
  );

drop policy if exists "Admins manage all advertisements" on public.advertisements;
create policy "Admins manage all advertisements"
  on public.advertisements for all
  to authenticated
  using (public.is_jobconnect_admin())
  with check (public.is_jobconnect_admin());

drop policy if exists "Admins read advertisement analytics" on public.advertisement_analytics;
create policy "Admins read advertisement analytics"
  on public.advertisement_analytics for select
  to authenticated
  using (public.is_jobconnect_admin());

-- =========================================================================
-- 8. SUPABASE STORAGE BUCKETS & ACCESS POLICIES
-- =========================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'cv-documents',
    'cv-documents',
    false,
    5242880,
    array[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'profile-images',
    'profile-images',
    true,
    3145728,
    array['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'company-logos',
    'company-logos',
    true,
    3145728,
    array['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'advertisements',
    'advertisements',
    true,
    5242880,
    array['image/png', 'image/jpeg', 'image/webp']
  )
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- A. Private CV Documents Bucket (cv-documents)
drop policy if exists "Seekers manage own CVs" on storage.objects;
create policy "Seekers manage own CVs"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'cv-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'cv-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Employers and admins read applicant CVs" on storage.objects;
create policy "Employers and admins read applicant CVs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'cv-documents'
    and (
      public.is_jobconnect_admin()
      or exists (
        select 1
        from public.job_applications ja
        join public.jobs j on j.id = ja.job_id
        join public.companies c on c.id = j.company_id
        where ja.cv_storage_path = storage.objects.name
          and c.owner_user_id = auth.uid()
      )
    )
  );

-- B. Profile Images Bucket (profile-images)
drop policy if exists "Public views profile images" on storage.objects;
create policy "Public views profile images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'profile-images');

drop policy if exists "Users manage own profile images" on storage.objects;
create policy "Users manage own profile images"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- C. Company Logos Bucket (company-logos)
drop policy if exists "Public views company logos" on storage.objects;
create policy "Public views company logos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'company-logos');

drop policy if exists "Company owners manage own company logos" on storage.objects;
create policy "Company owners manage own company logos"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'company-logos'
    and (
      public.is_jobconnect_admin()
      or exists (
        select 1 from public.companies c
        where c.id::text = (storage.foldername(storage.objects.name))[1]
          and c.owner_user_id = auth.uid()
      )
    )
  )
  with check (
    bucket_id = 'company-logos'
    and (
      public.is_jobconnect_admin()
      or exists (
        select 1 from public.companies c
        where c.id::text = (storage.foldername(storage.objects.name))[1]
          and c.owner_user_id = auth.uid()
      )
    )
  );

-- D. Advertisements Bucket (advertisements)
drop policy if exists "Public views advertisement images" on storage.objects;
create policy "Public views advertisement images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'advertisements');

drop policy if exists "Admins manage advertisement images" on storage.objects;
create policy "Admins manage advertisement images"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'advertisements'
    and public.is_jobconnect_admin()
  )
  with check (
    bucket_id = 'advertisements'
    and public.is_jobconnect_admin()
  );
