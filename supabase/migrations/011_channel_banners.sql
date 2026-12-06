-- JobConnect256 Migration 011: WhatsApp & Telegram Channel Promotional Banners Settings
-- Run this eleventh in the Supabase SQL Editor after 001..010.
-- Extends existing singleton public.ad_settings table (RLS enforced: public read, admin write).

alter table public.ad_settings
  add column if not exists channel_banners jsonb not null default '{
    "intervalJobs": 5,
    "whatsapp": {
      "enabled": true,
      "heading": "Get DAILY Job Updates",
      "subheading": "JobConnect256 WhatsApp Channel",
      "url": "https://whatsapp.com/channel/jobconnect256"
    },
    "telegram": {
      "enabled": true,
      "heading": "Get DAILY Job Updates",
      "subheading": "JobConnect256 Telegram Channel",
      "url": "https://t.me/jobconnect256"
    }
  }'::jsonb;

alter table public.ad_settings drop constraint if exists ad_settings_channel_banners_object_check;
alter table public.ad_settings
  add constraint ad_settings_channel_banners_object_check
  check (jsonb_typeof(channel_banners) = 'object');

update public.ad_settings
set channel_banners = '{
  "intervalJobs": 5,
  "whatsapp": {
    "enabled": true,
    "heading": "Get DAILY Job Updates",
    "subheading": "JobConnect256 WhatsApp Channel",
    "url": "https://whatsapp.com/channel/jobconnect256"
  },
  "telegram": {
    "enabled": true,
    "heading": "Get DAILY Job Updates",
    "subheading": "JobConnect256 Telegram Channel",
    "url": "https://t.me/jobconnect256"
  }
}'::jsonb
where id = 1
  and (channel_banners is null or channel_banners = '{}'::jsonb);

notify pgrst, 'reload schema';
