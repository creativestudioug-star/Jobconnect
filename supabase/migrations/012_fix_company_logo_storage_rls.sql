-- JobConnect256 Migration 012: Fix Company Logo Storage RLS Policy
-- Run this twelfth in the Supabase SQL Editor after 001..011.
-- Fixes column-name shadowing in 003_rls_and_storage.sql where unqualified `name`
-- inside `select 1 from public.companies c` resolved to `c.name` instead of
-- `storage.objects.name`, blocking employer company logo uploads.

-- 1. Ensure company-logos bucket exists with expected limits and MIME allowlist
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'company-logos',
  'company-logos',
  true,
  3145728,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- 2. Explicit helper function so folder ownership checks never suffer column shadowing
create or replace function public.is_company_logo_owner(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public, storage
as $$
  select exists (
    select 1
    from public.companies c
    where c.id::text = coalesce(
      nullif((storage.foldername(object_name))[1], ''),
      split_part(object_name, '/', 1)
    )
      and c.owner_user_id = auth.uid()
  );
$$;

revoke all on function public.is_company_logo_owner(text) from public;
grant execute on function public.is_company_logo_owner(text) to authenticated;

-- 3. Replace company-logos storage policies with unambiguous storage.objects.name checks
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
      or public.is_company_logo_owner(storage.objects.name)
    )
  )
  with check (
    bucket_id = 'company-logos'
    and (
      public.is_jobconnect_admin()
      or public.is_company_logo_owner(storage.objects.name)
    )
  );
