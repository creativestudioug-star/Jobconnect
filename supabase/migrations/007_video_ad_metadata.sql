-- JobConnect Migration 007: Video Poster & Duration Metadata for Advertisements
-- Run this after 005_interstitial_ads.sql in the Supabase SQL Editor.

alter table public.advertisements
  add column if not exists poster_url text,
  add column if not exists poster_storage_path text,
  add column if not exists duration_seconds integer not null default 15
    check (duration_seconds between 5 and 300);

-- Reload PostgREST schema cache so new columns are immediately available
notify pgrst, 'reload schema';
