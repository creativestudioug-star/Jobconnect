-- JobConnect Migration 004: Promote Designated Admin Account
-- Run this in the Supabase SQL Editor after 001_core_schema.sql, 002_advertisements.sql, and 003_rls_and_storage.sql.
-- Target admin email: creativestudioug@gmail.com

-- 1. If the user already exists in auth.users (even if created before 001_core_schema.sql),
--    ensure a profiles row exists and promote it to active admin.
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
select
  u.id,
  lower(u.email),
  case
    when char_length(trim(coalesce(u.raw_user_meta_data ->> 'full_name', ''))) >= 2
      then trim(u.raw_user_meta_data ->> 'full_name')
    when char_length(trim(split_part(u.email, '@', 1))) >= 2
      then trim(split_part(u.email, '@', 1))
    else 'JobConnect Admin'
  end,
  coalesce(u.raw_user_meta_data ->> 'phone', ''),
  'admin',
  'active',
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'location'), ''), 'Kampala'),
  'Engineering & IT',
  'Platform Administrator'
from auth.users u
where lower(u.email) = 'creativestudioug@gmail.com'
on conflict (id) do update
set role = 'admin',
    status = 'active';

-- 2. Also update any matching profile row directly by email.
update public.profiles
set role = 'admin',
    status = 'active'
where lower(email) = 'creativestudioug@gmail.com';

-- 3. If creativestudioug@gmail.com signs up (and confirms email) after migrations run,
--    automatically promote that verified account to admin.
create or replace function public.promote_designated_admin_on_confirm()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if lower(new.email) = 'creativestudioug@gmail.com'
     and new.email_confirmed_at is not null then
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
