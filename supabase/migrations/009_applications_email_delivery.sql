-- JobConnect256 Migration 009: Automated CV Applications, Withdrawal & Email Delivery Tracking
-- Run this ninth in the Supabase SQL Editor after 001..008.

-- 1. Extend companies with application receiving email, verification & delivery preferences
alter table public.companies
  add column if not exists application_email text,
  add column if not exists application_email_verified boolean not null default false,
  add column if not exists application_email_verified_at timestamptz,
  add column if not exists application_delivery_mode text not null default 'both';

do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.companies'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%application_delivery_mode%'
  loop
    execute format('alter table public.companies drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.companies
  add constraint companies_application_delivery_mode_check
  check (application_delivery_mode in ('email', 'dashboard', 'both'));

-- Backfill application_email from existing company work email
update public.companies
set application_email = lower(email)
where application_email is null or trim(application_email) = '';

-- Keep application_email synced on insert and guard verification flags from direct client tampering
create or replace function public.guard_company_application_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.application_email is null or trim(new.application_email) = '' then
    new.application_email := lower(coalesce(new.email, ''));
  else
    new.application_email := lower(trim(new.application_email));
  end if;

  -- Direct client updates (authenticated JWT, non-admin) cannot forge application_email_verified
  if auth.uid() is not null and not public.is_jobconnect_admin() then
    if tg_op = 'INSERT' then
      new.application_email_verified := false;
      new.application_email_verified_at := null;
    elsif tg_op = 'UPDATE' then
      if new.application_email is distinct from old.application_email then
        new.application_email_verified := false;
        new.application_email_verified_at := null;
      else
        new.application_email_verified := old.application_email_verified;
        new.application_email_verified_at := old.application_email_verified_at;
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_companies_application_email_guard on public.companies;
create trigger trg_companies_application_email_guard
  before insert or update on public.companies
  for each row execute function public.guard_company_application_email();

-- 2. Employer Email Verification Codes (accessed strictly by Edge Functions via service_role)
create table if not exists public.employer_email_verifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_employer_email_verifications_lookup
  on public.employer_email_verifications (company_id, email, created_at desc);

alter table public.employer_email_verifications enable row level security;
-- No anon/authenticated policies: only service_role can read/write verification hashes.

-- 3. Update job_applications: optional cover_note, withdrawn status, reference number & email delivery tracking
do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.job_applications'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%cover_note%'
        or pg_get_constraintdef(oid) ilike '%status%'
      )
  loop
    execute format('alter table public.job_applications drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.job_applications
  alter column cover_note set default '';

alter table public.job_applications
  add column if not exists application_reference text,
  add column if not exists withdrawn_at timestamptz,
  add column if not exists email_delivery_status text not null default 'pending',
  add column if not exists email_delivery_attempts integer not null default 0,
  add column if not exists email_delivery_error text,
  add column if not exists email_last_attempt_at timestamptz,
  add column if not exists email_sent_at timestamptz,
  add column if not exists applicant_confirmation_sent boolean not null default false;

alter table public.job_applications
  add constraint job_applications_status_check
  check (status in ('submitted', 'under_review', 'shortlisted', 'interview', 'rejected', 'withdrawn'));

alter table public.job_applications
  add constraint job_applications_email_delivery_status_check
  check (email_delivery_status in ('pending', 'sent', 'failed', 'skipped'));

alter table public.job_applications
  add constraint job_applications_email_delivery_attempts_check
  check (email_delivery_attempts >= 0);

update public.job_applications
set application_reference = 'JC256-' || to_char(created_at at time zone 'UTC', 'YYYYMMDD') || '-' || upper(substr(replace(id::text, '-', ''), 1, 6))
where application_reference is null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.job_applications'::regclass
      and conname = 'job_applications_application_reference_key'
  ) then
    alter table public.job_applications
      add constraint job_applications_application_reference_key unique (application_reference);
  end if;
end $$;

-- 4. Application reference generator + submission rate limiter + update field guard
create or replace function public.prepare_job_application_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  if new.application_reference is null or trim(new.application_reference) = '' then
    new.application_reference :=
      'JC256-' || to_char(now() at time zone 'UTC', 'YYYYMMDD') || '-' ||
      upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  end if;

  if new.cover_note is null then
    new.cover_note := '';
  end if;

  -- Enforce server-side submission rate limit for authenticated seekers (max 8 per 10 minutes)
  if auth.uid() is not null and not public.is_jobconnect_admin() then
    select count(*) into recent_count
    from public.job_applications
    where seeker_id = new.seeker_id
      and created_at >= now() - interval '10 minutes';

    if recent_count >= 8 then
      raise exception 'Too many applications submitted recently. Please wait a few minutes before applying again.';
    end if;

    -- Always start email delivery state cleanly on client inserts
    new.email_delivery_status := 'pending';
    new.email_delivery_attempts := 0;
    new.email_delivery_error := null;
    new.email_last_attempt_at := null;
    new.email_sent_at := null;
    new.applicant_confirmation_sent := false;
    new.withdrawn_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_job_applications_prepare_insert on public.job_applications;
create trigger trg_job_applications_prepare_insert
  before insert on public.job_applications
  for each row execute function public.prepare_job_application_insert();

create or replace function public.guard_job_application_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_employer_owner boolean := false;
begin
  if auth.uid() is not null and not public.is_jobconnect_admin() then
    select exists (
      select 1
      from public.jobs j
      join public.companies c on c.id = j.company_id
      where j.id = old.job_id and c.owner_user_id = auth.uid()
    ) into is_employer_owner;

    -- Seekers can only change status to 'withdrawn' and cannot modify delivery or employer fields
    if old.seeker_id = auth.uid() and not is_employer_owner then
      if new.status <> 'withdrawn' or old.status not in ('submitted', 'under_review') then
        raise exception 'Only submitted or under-review applications can be withdrawn.';
      end if;
      new.job_id := old.job_id;
      new.seeker_id := old.seeker_id;
      new.seeker_name := old.seeker_name;
      new.seeker_email := old.seeker_email;
      new.seeker_phone := old.seeker_phone;
      new.cv_file_name := old.cv_file_name;
      new.cv_storage_path := old.cv_storage_path;
      new.cover_note := old.cover_note;
      new.application_reference := old.application_reference;
      new.email_delivery_status := old.email_delivery_status;
      new.email_delivery_attempts := old.email_delivery_attempts;
      new.email_delivery_error := old.email_delivery_error;
      new.email_last_attempt_at := old.email_last_attempt_at;
      new.email_sent_at := old.email_sent_at;
      new.applicant_confirmation_sent := old.applicant_confirmation_sent;
      new.withdrawn_at := now();
    elsif is_employer_owner then
      -- Employers cannot forge email delivery logs or rewrite applicant contact/CV details
      new.job_id := old.job_id;
      new.seeker_id := old.seeker_id;
      new.seeker_name := old.seeker_name;
      new.seeker_email := old.seeker_email;
      new.seeker_phone := old.seeker_phone;
      new.cv_file_name := old.cv_file_name;
      new.cv_storage_path := old.cv_storage_path;
      new.cover_note := old.cover_note;
      new.application_reference := old.application_reference;
      new.email_delivery_status := old.email_delivery_status;
      new.email_delivery_attempts := old.email_delivery_attempts;
      new.email_delivery_error := old.email_delivery_error;
      new.email_last_attempt_at := old.email_last_attempt_at;
      new.email_sent_at := old.email_sent_at;
      new.applicant_confirmation_sent := old.applicant_confirmation_sent;
      new.withdrawn_at := old.withdrawn_at;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_job_applications_guard_update on public.job_applications;
create trigger trg_job_applications_guard_update
  before update on public.job_applications
  for each row execute function public.guard_job_application_update();

-- Allow seekers to withdraw their own submitted / under_review applications
drop policy if exists "Seekers withdraw own active applications" on public.job_applications;
create policy "Seekers withdraw own active applications"
  on public.job_applications for update
  to authenticated
  using (
    seeker_id = auth.uid()
    and status in ('submitted', 'under_review')
  )
  with check (
    seeker_id = auth.uid()
    and status = 'withdrawn'
  );

-- Update application lifecycle trigger to handle withdrawals cleanly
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
        '/applicants'
      );
    end if;
  elsif tg_op = 'DELETE' then
    if old.status <> 'withdrawn' then
      update public.jobs
      set applicants_count = greatest(0, applicants_count - 1)
      where id = old.job_id;
    end if;
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    select j.title, c.owner_user_id
    into target_job_title, employer_user_id
    from public.jobs j
    join public.companies c on c.id = j.company_id
    where j.id = new.job_id;

    if new.status = 'withdrawn' and old.status <> 'withdrawn' then
      update public.jobs
      set applicants_count = greatest(0, applicants_count - 1)
      where id = new.job_id;

      if employer_user_id is not null then
        insert into public.notifications (user_id, title, message, type, link_path)
        values (
          employer_user_id,
          'Application Withdrawn',
          new.seeker_name || ' withdrew their application for ' || coalesce(target_job_title, 'your vacancy') || '.',
          'application',
          '/applicants'
        );
      end if;
    else
      insert into public.notifications (user_id, title, message, type, link_path)
      values (
        new.seeker_id,
        'Application Status Updated',
        'Your application for ' || coalesce(target_job_title, 'a role') || ' moved to ' || replace(new.status, '_', ' ') || '.',
        'application',
        '/applications'
      );
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

-- 5. Application Email Delivery Logs Table
create table if not exists public.application_email_logs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.job_applications(id) on delete cascade,
  recipient_email text not null,
  recipient_role text not null check (recipient_role in ('employer', 'applicant')),
  delivery_status text not null check (delivery_status in ('sent', 'failed', 'skipped')),
  provider text not null default 'resend',
  provider_message_id text,
  error_message text,
  attempt_number integer not null default 1 check (attempt_number >= 1),
  created_at timestamptz not null default now()
);

create index if not exists idx_application_email_logs_app
  on public.application_email_logs (application_id, created_at desc);

alter table public.application_email_logs enable row level security;

drop policy if exists "Employers and admins read email delivery logs" on public.application_email_logs;
create policy "Employers and admins read email delivery logs"
  on public.application_email_logs for select
  to authenticated
  using (
    public.is_jobconnect_admin()
    or exists (
      select 1
      from public.job_applications ja
      join public.jobs j on j.id = ja.job_id
      join public.companies c on c.id = j.company_id
      where ja.id = application_email_logs.application_id
        and c.owner_user_id = auth.uid()
    )
  );

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
