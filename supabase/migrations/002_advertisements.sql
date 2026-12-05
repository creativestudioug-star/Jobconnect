-- JobConnect Migration 002: Advertisements & Analytics Schema
-- Run this second in the Supabase SQL Editor (depends on 001_core_schema.sql).

-- 1. Advertisements Table
create table if not exists public.advertisements (
  id uuid primary key default gen_random_uuid(),
  advertiser_name text not null check (char_length(trim(advertiser_name)) between 2 and 120),
  title text not null check (char_length(trim(title)) between 3 and 140),
  description text not null check (char_length(trim(description)) between 10 and 400),
  destination_url text not null check (destination_url ~* '^https?://[a-z0-9.-]+'),
  image_url text not null check (image_url ~* '^https?://'),
  image_storage_path text,
  placement text not null check (
    placement in ('homepage_banner', 'sidebar', 'in_feed', 'sponsored_job', 'career_news')
  ),
  device_target text not null check (device_target in ('desktop', 'mobile', 'both')),
  status text not null default 'draft' check (status in ('active', 'paused', 'archived', 'draft')),
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  impressions_count bigint not null default 0 check (impressions_count >= 0),
  clicks_count bigint not null default 0 check (clicks_count >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advertisements_valid_schedule check (expires_at > starts_at)
);

create index if not exists idx_advertisements_active_lookup
  on public.advertisements (placement, status, starts_at, expires_at);

drop trigger if exists trg_advertisements_updated_at on public.advertisements;
create trigger trg_advertisements_updated_at
  before update on public.advertisements
  for each row execute function public.set_updated_at();

-- 2. Advertisement Analytics Table
create table if not exists public.advertisement_analytics (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  event_type text not null check (event_type in ('impression', 'click')),
  placement text not null check (
    placement in ('homepage_banner', 'sidebar', 'in_feed', 'sponsored_job', 'career_news')
  ),
  device_type text not null check (device_type in ('desktop', 'mobile')),
  occurred_at timestamptz not null default now()
);

create index if not exists idx_ad_analytics_ad_time
  on public.advertisement_analytics (advertisement_id, occurred_at desc);

-- 3. Atomic Impression & Click Tracking RPCs for Public Visitors
create or replace function public.record_ad_impression(
  p_advertisement_id uuid,
  p_placement text,
  p_device_type text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_placement not in ('homepage_banner', 'sidebar', 'in_feed', 'sponsored_job', 'career_news')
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

  insert into public.advertisement_analytics (advertisement_id, event_type, placement, device_type)
  values (p_advertisement_id, 'impression', p_placement, p_device_type);
end;
$$;

create or replace function public.record_ad_click(
  p_advertisement_id uuid,
  p_placement text,
  p_device_type text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_placement not in ('homepage_banner', 'sidebar', 'in_feed', 'sponsored_job', 'career_news')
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

  insert into public.advertisement_analytics (advertisement_id, event_type, placement, device_type)
  values (p_advertisement_id, 'click', p_placement, p_device_type);
end;
$$;

grant execute on function public.record_ad_impression(uuid, text, text) to anon, authenticated;
grant execute on function public.record_ad_click(uuid, text, text) to anon, authenticated;
