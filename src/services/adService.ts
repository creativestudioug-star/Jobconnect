import {
  AD_STORAGE_BUCKET,
  SUPABASE_TABLES,
  isSupabaseConfigured,
  requireSupabase,
  supabase,
} from '../lib/supabaseClient';
import {
  AdAnalyticsEvent,
  AdDeviceTarget,
  AdDisplaySettings,
  AdMediaType,
  AdPlacement,
  AdStatus,
  AdTargetPage,
  Advertisement,
  AdvertisementInput,
  ChannelBannersSettings,
} from '../types/database';
import {
  detectAdMediaTypeFromUrl,
  isAdCurrentlyActive,
  sanitizeAdStorageFileName,
  validateAdDisplaySettings,
  validateAdImageFile,
  validateAdMediaFile,
  validateAdSchedule,
  validateChannelBannersSettings,
  validateDestinationUrl,
} from './adValidation';

export const ADS_UPDATED_EVENT = 'jobconnect:ads-updated';
export const AD_SETTINGS_UPDATED_EVENT = 'jobconnect:ad-settings-updated';
export const CHANNEL_BANNERS_UPDATED_EVENT = 'jobconnect:channel-banners-updated';

export const DEFAULT_AD_SETTINGS: AdDisplaySettings = {
  initialDelaySeconds: 60,
  repeatIntervalSeconds: 180,
  adsEnabled: true,
};

export const DEFAULT_CHANNEL_BANNERS_SETTINGS: ChannelBannersSettings = {
  intervalJobs: 5,
  whatsapp: {
    enabled: true,
    heading: 'Get DAILY Job Updates',
    subheading: 'JobConnect256 WhatsApp Channel',
    url: 'https://whatsapp.com/channel/jobconnect256',
  },
  telegram: {
    enabled: true,
    heading: 'Get DAILY Job Updates',
    subheading: 'JobConnect256 Telegram Channel',
    url: 'https://t.me/jobconnect256',
  },
};

interface SupabaseAdRow {
  id: string;
  advertiser_name: string;
  title: string;
  description: string;
  destination_url: string;
  image_url: string;
  image_storage_path: string | null;
  poster_url?: string | null;
  poster_storage_path?: string | null;
  media_type?: AdMediaType | null;
  duration_seconds?: number | null;
  cta_label?: string | null;
  priority?: number | null;
  max_impressions_per_day?: number | null;
  target_pages?: AdTargetPage[] | null;
  placement: AdPlacement;
  device_target: AdDeviceTarget;
  status: AdStatus;
  starts_at: string;
  expires_at: string;
  impressions_count: number;
  clicks_count: number;
  created_at: string;
  updated_at: string;
}

interface SupabaseAdSettingsRow {
  id: number;
  initial_delay_seconds: number;
  repeat_interval_seconds: number;
  ads_enabled: boolean;
  updated_at: string;
}

interface SupabaseAdAnalyticsRow {
  id: string;
  advertisement_id: string;
  event_type: 'impression' | 'click';
  placement: AdPlacement;
  device_type: 'desktop' | 'mobile';
  page_path?: string | null;
  occurred_at: string;
}

function mapRowToAd(row: SupabaseAdRow): Advertisement {
  const detectedType =
    row.media_type === 'video' || detectAdMediaTypeFromUrl(row.image_url) === 'video'
      ? 'video'
      : 'image';

  return {
    id: row.id,
    advertiserName: row.advertiser_name,
    title: row.title,
    description: row.description,
    destinationUrl: row.destination_url,
    imageUrl: row.image_url,
    imageStoragePath: row.image_storage_path ?? undefined,
    posterUrl: row.poster_url ?? undefined,
    posterStoragePath: row.poster_storage_path ?? undefined,
    mediaType: detectedType,
    durationSeconds:
      typeof row.duration_seconds === 'number' && row.duration_seconds > 0
        ? row.duration_seconds
        : 15,
    ctaLabel: row.cta_label?.trim() || 'Learn More',
    priority: Number(row.priority ?? 5),
    maxImpressionsPerDay: Math.max(1, Number(row.max_impressions_per_day ?? 3)),
    targetPages:
      Array.isArray(row.target_pages) && row.target_pages.length > 0
        ? row.target_pages
        : ['all'],
    placement: row.placement || 'interstitial',
    deviceTarget: row.device_target,
    status: row.status,
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
    impressionsCount: Number(row.impressions_count ?? 0),
    clicksCount: Number(row.clicks_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function emitAdsUpdated(): void {
  window.dispatchEvent(new CustomEvent(ADS_UPDATED_EVENT));
}

function emitAdSettingsUpdated(): void {
  window.dispatchEvent(new CustomEvent(AD_SETTINGS_UPDATED_EVENT));
}

function emitChannelBannersUpdated(): void {
  window.dispatchEvent(new CustomEvent(CHANNEL_BANNERS_UPDATED_EVENT));
}

function normalizeChannelBannersRow(
  raw: unknown,
  updatedAt?: string
): ChannelBannersSettings {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const waRaw =
    obj.whatsapp && typeof obj.whatsapp === 'object'
      ? (obj.whatsapp as Record<string, unknown>)
      : {};
  const tgRaw =
    obj.telegram && typeof obj.telegram === 'object'
      ? (obj.telegram as Record<string, unknown>)
      : {};

  const waUrlCheck = validateDestinationUrl(String(waRaw.url || ''));
  const tgUrlCheck = validateDestinationUrl(String(tgRaw.url || ''));

  const intervalNum = Number(obj.intervalJobs ?? DEFAULT_CHANNEL_BANNERS_SETTINGS.intervalJobs);

  return {
    intervalJobs:
      Number.isFinite(intervalNum) && intervalNum >= 3 && intervalNum <= 50
        ? Math.round(intervalNum)
        : DEFAULT_CHANNEL_BANNERS_SETTINGS.intervalJobs,
    whatsapp: {
      enabled:
        typeof waRaw.enabled === 'boolean'
          ? waRaw.enabled
          : DEFAULT_CHANNEL_BANNERS_SETTINGS.whatsapp.enabled,
      heading:
        typeof waRaw.heading === 'string' && waRaw.heading.trim()
          ? waRaw.heading.trim()
          : DEFAULT_CHANNEL_BANNERS_SETTINGS.whatsapp.heading,
      subheading:
        typeof waRaw.subheading === 'string' && waRaw.subheading.trim()
          ? waRaw.subheading.trim()
          : DEFAULT_CHANNEL_BANNERS_SETTINGS.whatsapp.subheading,
      url:
        waUrlCheck.valid && waUrlCheck.normalizedUrl
          ? waUrlCheck.normalizedUrl
          : DEFAULT_CHANNEL_BANNERS_SETTINGS.whatsapp.url,
    },
    telegram: {
      enabled:
        typeof tgRaw.enabled === 'boolean'
          ? tgRaw.enabled
          : DEFAULT_CHANNEL_BANNERS_SETTINGS.telegram.enabled,
      heading:
        typeof tgRaw.heading === 'string' && tgRaw.heading.trim()
          ? tgRaw.heading.trim()
          : DEFAULT_CHANNEL_BANNERS_SETTINGS.telegram.heading,
      subheading:
        typeof tgRaw.subheading === 'string' && tgRaw.subheading.trim()
          ? tgRaw.subheading.trim()
          : DEFAULT_CHANNEL_BANNERS_SETTINGS.telegram.subheading,
      url:
        tgUrlCheck.valid && tgUrlCheck.normalizedUrl
          ? tgUrlCheck.normalizedUrl
          : DEFAULT_CHANNEL_BANNERS_SETTINGS.telegram.url,
    },
    updatedAt,
  };
}

function isVideoMetadataSchemaError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  const code = (error.code || '').toUpperCase();
  return (
    code === 'PGRST204' ||
    code === '42703' ||
    msg.includes('poster_url') ||
    msg.includes('poster_storage_path') ||
    msg.includes('duration_seconds')
  );
}

function isLegacyAdSchemaError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  const code = (error.code || '').toUpperCase();
  return (
    code === 'PGRST204' ||
    code === '42703' ||
    msg.includes('schema cache') ||
    msg.includes('cta_label') ||
    msg.includes('media_type') ||
    msg.includes('max_impressions_per_day') ||
    msg.includes('target_pages') ||
    msg.includes('priority') ||
    msg.includes('poster_url') ||
    msg.includes('duration_seconds') ||
    msg.includes('advertisements_placement_check')
  );
}

function toLegacyPlacement(placement?: AdPlacement): AdPlacement {
  if (!placement || placement === 'interstitial') return 'homepage_banner';
  return placement;
}

export const adService = {
  isSupabaseLive(): boolean {
    return Boolean(supabase && isSupabaseConfigured);
  },

  async uploadAdMedia(
    file: File
  ): Promise<{ imageUrl: string; imageStoragePath: string; mediaType: AdMediaType }> {
    const check = validateAdMediaFile(file);
    if (!check.valid || !check.mediaType) {
      throw new Error(check.error || 'Invalid advertisement media file.');
    }

    const client = requireSupabase();
    const folder = check.mediaType === 'video' ? 'videos' : 'creatives';
    const storagePath = `${folder}/${sanitizeAdStorageFileName(file.name)}`;

    const { error: uploadError } = await client.storage
      .from(AD_STORAGE_BUCKET)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
    }

    const { data: publicUrlData } = client.storage
      .from(AD_STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    return {
      imageUrl: publicUrlData.publicUrl,
      imageStoragePath: storagePath,
      mediaType: check.mediaType,
    };
  },

  async uploadAdPoster(
    file: File
  ): Promise<{ posterUrl: string; posterStoragePath: string }> {
    const check = validateAdImageFile(file);
    if (!check.valid) {
      throw new Error(check.error || 'Upload a PNG, JPG, JPEG, or WebP poster image.');
    }

    const client = requireSupabase();
    const storagePath = `posters/${sanitizeAdStorageFileName(file.name)}`;

    const { error: uploadError } = await client.storage
      .from(AD_STORAGE_BUCKET)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Supabase poster upload failed: ${uploadError.message}`);
    }

    const { data: publicUrlData } = client.storage
      .from(AD_STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    return {
      posterUrl: publicUrlData.publicUrl,
      posterStoragePath: storagePath,
    };
  },

  async fetchAdSettings(): Promise<AdDisplaySettings> {
    if (!supabase) return DEFAULT_AD_SETTINGS;

    const { data, error } = await supabase
      .from(SUPABASE_TABLES.adSettings)
      .select('id, initial_delay_seconds, repeat_interval_seconds, ads_enabled, updated_at')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_AD_SETTINGS;
    }

    const row = data as SupabaseAdSettingsRow;
    return {
      initialDelaySeconds: Math.max(5, Number(row.initial_delay_seconds ?? 60)),
      repeatIntervalSeconds: Math.max(15, Number(row.repeat_interval_seconds ?? 180)),
      adsEnabled: Boolean(row.ads_enabled),
      updatedAt: row.updated_at,
    };
  },

  async updateAdSettings(
    settings: Omit<AdDisplaySettings, 'updatedAt'>
  ): Promise<AdDisplaySettings> {
    const validation = validateAdDisplaySettings(
      settings.initialDelaySeconds,
      settings.repeatIntervalSeconds
    );
    if (!validation.valid) {
      throw new Error(validation.error || 'Invalid display interval settings.');
    }

    const client = requireSupabase();
    const { data: authData } = await client.auth.getUser();

    const { data, error } = await client
      .from(SUPABASE_TABLES.adSettings)
      .upsert(
        {
          id: 1,
          initial_delay_seconds: Math.round(settings.initialDelaySeconds),
          repeat_interval_seconds: Math.round(settings.repeatIntervalSeconds),
          ads_enabled: Boolean(settings.adsEnabled),
          updated_by: authData.user?.id ?? null,
        },
        { onConflict: 'id' }
      )
      .select('id, initial_delay_seconds, repeat_interval_seconds, ads_enabled, updated_at')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Unable to save advertisement interval settings.');
    }

    emitAdSettingsUpdated();
    const row = data as SupabaseAdSettingsRow;
    return {
      initialDelaySeconds: Number(row.initial_delay_seconds),
      repeatIntervalSeconds: Number(row.repeat_interval_seconds),
      adsEnabled: Boolean(row.ads_enabled),
      updatedAt: row.updated_at,
    };
  },

  async fetchChannelBannerSettings(): Promise<ChannelBannersSettings> {
    if (!supabase) return DEFAULT_CHANNEL_BANNERS_SETTINGS;

    const { data, error } = await supabase
      .from(SUPABASE_TABLES.adSettings)
      .select('id, channel_banners, updated_at')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_CHANNEL_BANNERS_SETTINGS;
    }

    const row = data as { channel_banners?: unknown; updated_at?: string };
    return normalizeChannelBannersRow(row.channel_banners, row.updated_at);
  },

  async updateChannelBannerSettings(
    settings: Omit<ChannelBannersSettings, 'updatedAt'>
  ): Promise<ChannelBannersSettings> {
    const validation = validateChannelBannersSettings(settings);
    if (!validation.valid || !validation.sanitized) {
      throw new Error(validation.error || 'Invalid social channel banner settings.');
    }

    const client = requireSupabase();
    const { data: authData } = await client.auth.getUser();

    let { data, error } = await client
      .from(SUPABASE_TABLES.adSettings)
      .update({
        channel_banners: validation.sanitized,
        updated_by: authData.user?.id ?? null,
      })
      .eq('id', 1)
      .select('id, channel_banners, updated_at')
      .maybeSingle();

    if (!error && !data) {
      const insertAttempt = await client
        .from(SUPABASE_TABLES.adSettings)
        .upsert(
          {
            id: 1,
            initial_delay_seconds: DEFAULT_AD_SETTINGS.initialDelaySeconds,
            repeat_interval_seconds: DEFAULT_AD_SETTINGS.repeatIntervalSeconds,
            ads_enabled: DEFAULT_AD_SETTINGS.adsEnabled,
            channel_banners: validation.sanitized,
            updated_by: authData.user?.id ?? null,
          },
          { onConflict: 'id' }
        )
        .select('id, channel_banners, updated_at')
        .single();
      data = insertAttempt.data;
      error = insertAttempt.error;
    }

    if (error || !data) {
      const msg = error?.message || 'Unable to save channel banner settings.';
      if (msg.toLowerCase().includes('channel_banners')) {
        throw new Error(
          'Database column channel_banners is missing. Run supabase/migrations/011_channel_banners.sql in your Supabase SQL Editor.'
        );
      }
      throw new Error(msg);
    }

    emitChannelBannersUpdated();
    const row = data as { channel_banners?: unknown; updated_at?: string };
    return normalizeChannelBannersRow(row.channel_banners, row.updated_at);
  },

  async fetchAllAds(): Promise<Advertisement[]> {
    const client = requireSupabase();
    let { data, error } = await client
      .from(SUPABASE_TABLES.advertisements)
      .select('*')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false });

    if (error && isLegacyAdSchemaError(error)) {
      const fallback = await client
        .from(SUPABASE_TABLES.advertisements)
        .select('*')
        .order('created_at', { ascending: false });
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      throw new Error(`Unable to fetch advertisements: ${error.message}`);
    }
    return ((data || []) as SupabaseAdRow[]).map(mapRowToAd);
  },

  async fetchActiveInterstitialAds(device: 'desktop' | 'mobile'): Promise<Advertisement[]> {
    if (!supabase) return [];
    const now = new Date();
    const nowIso = now.toISOString();

    let isLegacy = false;
    let { data, error } = await supabase
      .from(SUPABASE_TABLES.advertisements)
      .select('*')
      .eq('status', 'active')
      .lte('starts_at', nowIso)
      .gt('expires_at', nowIso)
      .in('device_target', ['both', device])
      .order('priority', { ascending: false })
      .order('created_at', { ascending: true });

    if (error && isLegacyAdSchemaError(error)) {
      isLegacy = true;
      const fallback = await supabase
        .from(SUPABASE_TABLES.advertisements)
        .select('*')
        .eq('status', 'active')
        .lte('starts_at', nowIso)
        .gt('expires_at', nowIso)
        .in('device_target', ['both', device])
        .order('created_at', { ascending: true });
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      return [];
    }

    return ((data || []) as SupabaseAdRow[])
      .map(mapRowToAd)
      .filter((ad) => isAdCurrentlyActive(ad, now))
      .filter((ad) => isLegacy || ad.placement === 'interstitial');
  },

  async fetchActiveBannerAds(device: 'desktop' | 'mobile'): Promise<Advertisement[]> {
    if (!supabase) return [];
    const now = new Date();
    const nowIso = now.toISOString();

    let { data, error } = await supabase
      .from(SUPABASE_TABLES.advertisements)
      .select('*')
      .eq('status', 'active')
      .lte('starts_at', nowIso)
      .gt('expires_at', nowIso)
      .in('device_target', ['both', device])
      .neq('placement', 'interstitial')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: true });

    if (error && isLegacyAdSchemaError(error)) {
      const fallback = await supabase
        .from(SUPABASE_TABLES.advertisements)
        .select('*')
        .eq('status', 'active')
        .lte('starts_at', nowIso)
        .gt('expires_at', nowIso)
        .in('device_target', ['both', device])
        .order('created_at', { ascending: true });
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      return [];
    }

    return ((data || []) as SupabaseAdRow[])
      .map(mapRowToAd)
      .filter((ad) => isAdCurrentlyActive(ad, now))
      .filter((ad) => ad.placement !== 'interstitial');
  },

  async fetchAnalyticsEvents(limit = 500): Promise<AdAnalyticsEvent[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from(SUPABASE_TABLES.advertisementAnalytics)
      .select('id, advertisement_id, event_type, placement, device_type, page_path, occurred_at')
      .order('occurred_at', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return (data as SupabaseAdAnalyticsRow[]).map((row) => ({
      id: row.id,
      advertisementId: row.advertisement_id,
      eventType: row.event_type,
      placement: row.placement,
      deviceType: row.device_type,
      pagePath: row.page_path ?? '/',
      occurredAt: row.occurred_at,
    }));
  },

  async createAd(input: AdvertisementInput): Promise<Advertisement> {
    const urlCheck = validateDestinationUrl(input.destinationUrl);
    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      throw new Error(urlCheck.error || 'Invalid destination URL.');
    }

    const scheduleCheck = validateAdSchedule(input.startsAt, input.expiresAt);
    if (!scheduleCheck.valid) {
      throw new Error(scheduleCheck.error || 'Invalid advertisement schedule.');
    }

    if (!input.imageUrl.trim()) {
      throw new Error('Please upload an advertisement image or video before publishing.');
    }

    const client = requireSupabase();
    const { data: authData } = await client.auth.getUser();

    const targetPages: AdTargetPage[] =
      input.targetPages && input.targetPages.length > 0 ? input.targetPages : ['all'];

    const basePayload = {
      advertiser_name: input.advertiserName.trim(),
      title: input.title.trim(),
      description: input.description.trim(),
      destination_url: urlCheck.normalizedUrl,
      image_url: input.imageUrl,
      image_storage_path: input.imageStoragePath ?? null,
      device_target: input.deviceTarget,
      status: input.status,
      starts_at: new Date(input.startsAt).toISOString(),
      expires_at: new Date(input.expiresAt).toISOString(),
      created_by: authData.user?.id ?? null,
    };

    const v005Payload = {
      ...basePayload,
      media_type: input.mediaType || 'image',
      cta_label: (input.ctaLabel || 'Learn More').trim().slice(0, 40),
      priority: Math.min(10, Math.max(1, Math.round(input.priority || 5))),
      max_impressions_per_day: Math.min(
        100,
        Math.max(1, Math.round(input.maxImpressionsPerDay || 3))
      ),
      target_pages: targetPages,
      placement: input.placement || 'interstitial',
    };

    const fullPayload = {
      ...v005Payload,
      poster_url: input.posterUrl?.trim() || null,
      poster_storage_path: input.posterStoragePath ?? null,
      duration_seconds: Math.min(
        300,
        Math.max(5, Math.round(input.durationSeconds || 15))
      ),
    };

    let { data, error } = await client
      .from(SUPABASE_TABLES.advertisements)
      .insert(fullPayload)
      .select('*')
      .single();

    if (error && isVideoMetadataSchemaError(error)) {
      const v005Retry = await client
        .from(SUPABASE_TABLES.advertisements)
        .insert(v005Payload)
        .select('*')
        .single();
      data = v005Retry.data;
      error = v005Retry.error;
    }

    if (error && isLegacyAdSchemaError(error)) {
      const fallback = await client
        .from(SUPABASE_TABLES.advertisements)
        .insert({
          ...basePayload,
          placement: toLegacyPlacement(input.placement),
        })
        .select('*')
        .single();
      data = fallback.data;
      error = fallback.error;
    }

    if (error || !data) {
      throw new Error(error?.message || 'Failed to create advertisement.');
    }
    emitAdsUpdated();
    return mapRowToAd(data as SupabaseAdRow);
  },

  async updateAd(id: string, input: AdvertisementInput): Promise<Advertisement> {
    const urlCheck = validateDestinationUrl(input.destinationUrl);
    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      throw new Error(urlCheck.error || 'Invalid destination URL.');
    }

    const scheduleCheck = validateAdSchedule(input.startsAt, input.expiresAt);
    if (!scheduleCheck.valid) {
      throw new Error(scheduleCheck.error || 'Invalid schedule.');
    }

    const client = requireSupabase();
    const targetPages: AdTargetPage[] =
      input.targetPages && input.targetPages.length > 0 ? input.targetPages : ['all'];

    const basePayload = {
      advertiser_name: input.advertiserName.trim(),
      title: input.title.trim(),
      description: input.description.trim(),
      destination_url: urlCheck.normalizedUrl,
      image_url: input.imageUrl,
      image_storage_path: input.imageStoragePath ?? null,
      device_target: input.deviceTarget,
      status: input.status,
      starts_at: new Date(input.startsAt).toISOString(),
      expires_at: new Date(input.expiresAt).toISOString(),
    };

    const v005Payload = {
      ...basePayload,
      media_type: input.mediaType || 'image',
      cta_label: (input.ctaLabel || 'Learn More').trim().slice(0, 40),
      priority: Math.min(10, Math.max(1, Math.round(input.priority || 5))),
      max_impressions_per_day: Math.min(
        100,
        Math.max(1, Math.round(input.maxImpressionsPerDay || 3))
      ),
      target_pages: targetPages,
      placement: input.placement || 'interstitial',
    };

    const fullPayload = {
      ...v005Payload,
      poster_url: input.posterUrl?.trim() || null,
      poster_storage_path: input.posterStoragePath ?? null,
      duration_seconds: Math.min(
        300,
        Math.max(5, Math.round(input.durationSeconds || 15))
      ),
    };

    let { data, error } = await client
      .from(SUPABASE_TABLES.advertisements)
      .update(fullPayload)
      .eq('id', id)
      .select('*')
      .single();

    if (error && isVideoMetadataSchemaError(error)) {
      const v005Retry = await client
        .from(SUPABASE_TABLES.advertisements)
        .update(v005Payload)
        .eq('id', id)
        .select('*')
        .single();
      data = v005Retry.data;
      error = v005Retry.error;
    }

    if (error && isLegacyAdSchemaError(error)) {
      const fallback = await client
        .from(SUPABASE_TABLES.advertisements)
        .update({
          ...basePayload,
          placement: toLegacyPlacement(input.placement),
        })
        .eq('id', id)
        .select('*')
        .single();
      data = fallback.data;
      error = fallback.error;
    }

    if (error || !data) {
      throw new Error(error?.message || 'Failed to update advertisement.');
    }
    emitAdsUpdated();
    return mapRowToAd(data as SupabaseAdRow);
  },

  async updateAdStatus(id: string, status: AdStatus): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.advertisements)
      .update({ status })
      .eq('id', id);

    if (error) {
      throw new Error(`Unable to update status: ${error.message}`);
    }
    emitAdsUpdated();
  },

  async deleteAd(ad: Advertisement): Promise<void> {
    const client = requireSupabase();
    const pathsToRemove = [ad.imageStoragePath, ad.posterStoragePath].filter(
      (p): p is string => Boolean(p)
    );
    if (pathsToRemove.length > 0) {
      await client.storage.from(AD_STORAGE_BUCKET).remove(pathsToRemove);
    }
    const { error } = await client
      .from(SUPABASE_TABLES.advertisements)
      .delete()
      .eq('id', ad.id);

    if (error) {
      throw new Error(`Unable to delete advertisement: ${error.message}`);
    }
    emitAdsUpdated();
  },

  async recordImpression(
    adId: string,
    placement: AdPlacement,
    deviceType: 'desktop' | 'mobile',
    pagePath = '/'
  ): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.rpc('record_ad_impression', {
      p_advertisement_id: adId,
      p_placement: placement,
      p_device_type: deviceType,
      p_page_path: pagePath,
    });
    if (error) {
      await supabase.rpc('record_ad_impression', {
        p_advertisement_id: adId,
        p_placement: toLegacyPlacement(placement),
        p_device_type: deviceType,
      });
    }
  },

  async recordClick(
    adId: string,
    placement: AdPlacement,
    deviceType: 'desktop' | 'mobile',
    pagePath = '/'
  ): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.rpc('record_ad_click', {
      p_advertisement_id: adId,
      p_placement: placement,
      p_device_type: deviceType,
      p_page_path: pagePath,
    });
    if (error) {
      await supabase.rpc('record_ad_click', {
        p_advertisement_id: adId,
        p_placement: toLegacyPlacement(placement),
        p_device_type: deviceType,
      });
    }
  },
};
