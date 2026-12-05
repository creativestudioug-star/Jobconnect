-- JobConnect Migration 006: Strict Role-Based Access & Server-Side Admin Allowlist
-- Run this sixth in the Supabase SQL Editor (depends on 001–005).

-- 1. Private Server-Side Authorized Admin Email Store
--    RLS is enabled with ZERO public/authenticated policies so frontend clients cannot read it.
create table if not exists public.admin_authorized_emails (
  email text primary key,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.admin_authorized_emails enable row level security;
revoke all on table public.admin_authorized_emails from anon, authenticated;

insert into public.admin_authorized_emails (email, is_active)
values ('creativestudioug@gmail.com', true)
on conflict (email) do update
set is_active = excluded.is_active;

-- 2. Harden is_jobconnect_admin() to verify BOTH active profile role AND private server-side admin allowlist
create or replace function public.is_jobconnect_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    join public.admin_authorized_emails a on lower(a.email) = lower(u.email)
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.status = 'active'
      and u.email_confirmed_at is not null
      and a.is_active = true
  );
$$;

-- 3. Server-Side Admin Verification RPC (returns boolean only; never exposes admin email)
create or replace function public.verify_admin_access()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_jobconnect_admin();
$$;

revoke all on function public.verify_admin_access() from public;
grant execute on function public.verify_admin_access() to authenticated;

-- 4. Ensure non-allowlisted profiles can never hold or receive the 'admin' role
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_allowlisted boolean;
begin
  if auth.uid() is not null and not public.is_jobconnect_admin() then
    new.role := old.role;
    new.status := old.status;
  end if;

  if new.role = 'admin' then
    select exists (
      select 1
      from public.admin_authorized_emails a
      where lower(a.email) = lower(new.email)
        and a.is_active = true
    ) into is_allowlisted;

    if not coalesce(is_allowlisted, false) then
      raise exception 'Only the authorized platform administrator email may hold the admin role.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_prevent_escalation on public.profiles;
create trigger trg_profiles_prevent_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- 5. Sync promotion trigger with admin_authorized_emails
create or replace function public.promote_designated_admin_on_confirm()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null
     and exists (
       select 1
       from public.admin_authorized_emails a
       where lower(a.email) = lower(new.email)
         and a.is_active = true
     ) then
    update public.profiles
    set role = 'admin',
        status = 'active'
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists zz_promote_designated_admin on auth.users;
create trigger zz_promote_designated_admin
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.promote_designated_admin_on_confirm();

-- 6. Demote any profile accidentally marked as admin if not in admin_authorized_emails
update public.profiles p
set role = 'job_seeker'
where p.role = 'admin'
  and not exists (
    select 1
    from public.admin_authorized_emails a
    where lower(a.email) = lower(p.email)
      and a.is_active = true
  );

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
