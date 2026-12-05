import {
  AD_STORAGE_BUCKET,
  SUPABASE_TABLES,
  isSupabaseConfigured,
  requireSupabase,
  supabase,
} from '../lib/supabaseClient';
import {
  AdDeviceTarget,
  AdPlacement,
  AdStatus,
  Advertisement,
  AdvertisementInput,
} from '../types/database';
import {
  isAdCurrentlyActive,
  sanitizeAdStorageFileName,
  validateAdImageFile,
  validateAdSchedule,
  validateDestinationUrl,
} from './adValidation';

export const ADS_UPDATED_EVENT = 'jobconnect:ads-updated';

interface SupabaseAdRow {
  id: string;
  advertiser_name: string;
  title: string;
  description: string;
  destination_url: string;
  image_url: string;
  image_storage_path: string | null;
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

function mapRowToAd(row: SupabaseAdRow): Advertisement {
  return {
    id: row.id,
    advertiserName: row.advertiser_name,
    title: row.title,
    description: row.description,
    destinationUrl: row.destination_url,
    imageUrl: row.image_url,
    imageStoragePath: row.image_storage_path ?? undefined,
    placement: row.placement,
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

export const adService = {
  isSupabaseLive(): boolean {
    return Boolean(supabase && isSupabaseConfigured);
  },

  async uploadAdImage(file: File): Promise<{ imageUrl: string; imageStoragePath: string }> {
    const check = validateAdImageFile(file);
    if (!check.valid) {
      throw new Error(check.error || 'Invalid advertisement image.');
    }

    const client = requireSupabase();
    const storagePath = `creatives/${sanitizeAdStorageFileName(file.name)}`;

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
    };
  },

  async fetchAllAds(): Promise<Advertisement[]> {
    const client = requireSupabase();
    const { data, error } = await client
      .from(SUPABASE_TABLES.advertisements)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Unable to fetch advertisements: ${error.message}`);
    }
    return ((data || []) as SupabaseAdRow[]).map(mapRowToAd);
  },

  async fetchActiveAdsForPlacement(
    placement: AdPlacement,
    device: 'desktop' | 'mobile'
  ): Promise<Advertisement[]> {
    if (!supabase) return [];
    const now = new Date();
    const nowIso = now.toISOString();

    const { data, error } = await supabase
      .from(SUPABASE_TABLES.advertisements)
      .select('*')
      .eq('placement', placement)
      .eq('status', 'active')
      .lte('starts_at', nowIso)
      .gt('expires_at', nowIso)
      .in('device_target', ['both', device])
      .order('created_at', { ascending: false });

    if (error) {
      return [];
    }

    return ((data || []) as SupabaseAdRow[])
      .map(mapRowToAd)
      .filter((ad) => isAdCurrentlyActive(ad, now));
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
      throw new Error('Please upload an advertisement image before publishing.');
    }

    const client = requireSupabase();
    const { data: authData } = await client.auth.getUser();

    const { data, error } = await client
      .from(SUPABASE_TABLES.advertisements)
      .insert({
        advertiser_name: input.advertiserName.trim(),
        title: input.title.trim(),
        description: input.description.trim(),
        destination_url: urlCheck.normalizedUrl,
        image_url: input.imageUrl,
        image_storage_path: input.imageStoragePath ?? null,
        placement: input.placement,
        device_target: input.deviceTarget,
        status: input.status,
        starts_at: new Date(input.startsAt).toISOString(),
        expires_at: new Date(input.expiresAt).toISOString(),
        created_by: authData.user?.id ?? null,
      })
      .select('*')
      .single();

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
    const { data, error } = await client
      .from(SUPABASE_TABLES.advertisements)
      .update({
        advertiser_name: input.advertiserName.trim(),
        title: input.title.trim(),
        description: input.description.trim(),
        destination_url: urlCheck.normalizedUrl,
        image_url: input.imageUrl,
        image_storage_path: input.imageStoragePath ?? null,
        placement: input.placement,
        device_target: input.deviceTarget,
        status: input.status,
        starts_at: new Date(input.startsAt).toISOString(),
        expires_at: new Date(input.expiresAt).toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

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
    if (ad.imageStoragePath) {
      await client.storage.from(AD_STORAGE_BUCKET).remove([ad.imageStoragePath]);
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
    deviceType: 'desktop' | 'mobile'
  ): Promise<void> {
    if (!supabase) return;
    await supabase.rpc('record_ad_impression', {
      p_advertisement_id: adId,
      p_placement: placement,
      p_device_type: deviceType,
    });
  },

  async recordClick(
    adId: string,
    placement: AdPlacement,
    deviceType: 'desktop' | 'mobile'
  ): Promise<void> {
    if (!supabase) return;
    await supabase.rpc('record_ad_click', {
      p_advertisement_id: adId,
      p_placement: placement,
      p_device_type: deviceType,
    });
  },
};
