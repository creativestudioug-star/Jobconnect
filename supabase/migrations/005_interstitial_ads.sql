-- JobConnect Migration 005: Timed Interstitial Advertisement System & Video Media Support
-- Run this fifth in the Supabase SQL Editor (depends on 001–004).

-- 1. Extend public.advertisements for interstitial media, targeting, priority, and daily caps
alter table public.advertisements
  add column if not exists media_type text not null default 'image'
    check (media_type in ('image', 'video')),
  add column if not exists cta_label text not null default 'Learn More'
    check (char_length(trim(cta_label)) between 2 and 40),
  add column if not exists priority integer not null default 5
    check (priority between 1 and 10),
  add column if not exists max_impressions_per_day integer not null default 3
    check (max_impressions_per_day between 1 and 100),
  add column if not exists target_pages text[] not null default array['all']::text[];

-- Allow 'interstitial' alongside legacy placement values
do $$
declare
  c_name text;
begin
  for c_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'advertisements'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%placement%'
  loop
    execute format('alter table public.advertisements drop constraint %I', c_name);
  end loop;
end $$;

alter table public.advertisements
  alter column placement set default 'interstitial';

alter table public.advertisements
  add constraint advertisements_placement_check check (
    placement in ('interstitial', 'homepage_banner', 'sidebar', 'in_feed', 'sponsored_job', 'career_news')
  );

create index if not exists idx_advertisements_interstitial_schedule
  on public.advertisements (status, priority desc, starts_at, expires_at);

-- 2. Extend public.advertisement_analytics for interstitial placement and page tracking
do $$
declare
  c_name text;
begin
  for c_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'advertisement_analytics'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%placement%'
  loop
    execute format('alter table public.advertisement_analytics drop constraint %I', c_name);
  end loop;
end $$;

alter table public.advertisement_analytics
  add column if not exists page_path text not null default '/';

alter table public.advertisement_analytics
  add constraint advertisement_analytics_placement_check check (
    placement in ('interstitial', 'homepage_banner', 'sidebar', 'in_feed', 'sponsored_job', 'career_news')
  );

-- 3. Global Admin-Configurable Interstitial Display Settings (singleton row id = 1)
create table if not exists public.ad_settings (
  id integer primary key default 1 check (id = 1),
  initial_delay_seconds integer not null default 60 check (initial_delay_seconds between 5 and 3600),
  repeat_interval_seconds integer not null default 180 check (repeat_interval_seconds between 15 and 7200),
  ads_enabled boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_ad_settings_updated_at on public.ad_settings;
create trigger trg_ad_settings_updated_at
  before update on public.ad_settings
  for each row execute function public.set_updated_at();

insert into public.ad_settings (id, initial_delay_seconds, repeat_interval_seconds, ads_enabled)
values (1, 60, 180, true)
on conflict (id) do nothing;

alter table public.ad_settings enable row level security;

drop policy if exists "Public reads ad settings" on public.ad_settings;
create policy "Public reads ad settings"
  on public.ad_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins update ad settings" on public.ad_settings;
create policy "Admins update ad settings"
  on public.ad_settings for all
  to authenticated
  using (public.is_jobconnect_admin())
  with check (public.is_jobconnect_admin());

-- 4. Update Impression & Click Tracking RPCs for Interstitial + Page Analytics
drop function if exists public.record_ad_impression(uuid, text, text);
create or replace function public.record_ad_impression(
  p_advertisement_id uuid,
  p_placement text,
  p_device_type text,
  p_page_path text default '/'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_placement not in ('interstitial', 'homepage_banner', 'sidebar', 'in_feed', 'sponsored_job', 'career_news')
     or p_device_type not in ('desktop', 'mobile') then
    return;
  end if;

  if not exists (
    select 1 from public.advertisements
    where id = p_advertisement_id
      and status = 'active'
      and starts_at <= now()
      and expires_at > now()
  ) then
    return;
  end if;

  update public.advertisements
  set impressions_count = impressions_count + 1
  where id = p_advertisement_id;

  insert into public.advertisement_analytics (advertisement_id, event_type, placement, device_type, page_path)
  values (
    p_advertisement_id,
    'impression',
    p_placement,
    p_device_type,
    left(coalesce(nullif(trim(p_page_path), ''), '/'), 200)
  );
end;
$$;

drop function if exists public.record_ad_click(uuid, text, text);
create or replace function public.record_ad_click(
  p_advertisement_id uuid,
  p_placement text,
  p_device_type text,
  p_page_path text default '/'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_placement not in ('interstitial', 'homepage_banner', 'sidebar', 'in_feed', 'sponsored_job', 'career_news')
     or p_device_type not in ('desktop', 'mobile') then
    return;
  end if;

  if not exists (
    select 1 from public.advertisements
    where id = p_advertisement_id
      and status = 'active'
      and starts_at <= now()
      and expires_at > now()
  ) then
    return;
  end if;

  update public.advertisements
  set clicks_count = clicks_count + 1
  where id = p_advertisement_id;

  insert into public.advertisement_analytics (advertisement_id, event_type, placement, device_type, page_path)
  values (
    p_advertisement_id,
    'click',
    p_placement,
    p_device_type,
    left(coalesce(nullif(trim(p_page_path), ''), '/'), 200)
  );
end;
$$;

grant execute on function public.record_ad_impression(uuid, text, text, text) to anon, authenticated;
grant execute on function public.record_ad_click(uuid, text, text, text) to anon, authenticated;

-- 5. Expand 'advertisements' Storage Bucket to Support Promotional Videos (MP4/WebM) up to 25 MB
update storage.buckets
set file_size_limit = 26214400,
    allowed_mime_types = array[
      'image/png',
      'image/jpeg',
      'image/webp',
      'video/mp4',
      'video/webm'
    ]
where id = 'advertisements';

-- 6. Reload PostgREST schema cache so new columns (cta_label, media_type, priority, etc.) are immediately visible
notify pgrst, 'reload schema';

