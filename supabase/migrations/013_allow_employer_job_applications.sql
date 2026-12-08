-- JobConnect256 Migration 013: Allow Employers to Complete All Job Application Processes
-- Run this thirteenth in the Supabase SQL Editor after 001..012.

-- 1. Allow authenticated active/pending job_seeker AND employer accounts to submit
--    their own job applications to approved vacancies (suspended accounts remain blocked).
drop policy if exists "Job seekers submit own applications to approved jobs" on public.job_applications;
create policy "Job seekers submit own applications to approved jobs"
  on public.job_applications for insert
  to authenticated
  with check (
    seeker_id = auth.uid()
    and status = 'submitted'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role in ('job_seeker', 'employer')
        and p.status in ('active', 'pending')
    )
    and exists (
      select 1 from public.jobs j
      where j.id = job_applications.job_id and j.approval_status = 'approved'
    )
  );

-- 2. Ensure withdrawing one's own application sets withdrawn_at cleanly even if the
--    authenticated applicant also owns the target company.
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

    if old.seeker_id = auth.uid() and (not is_employer_owner or new.status = 'withdrawn') then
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

notify pgrst, 'reload schema';
