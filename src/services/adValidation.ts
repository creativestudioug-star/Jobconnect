import { AdDeviceTarget, AdPlacement, Advertisement } from '../types/database';

export const ALLOWED_AD_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const ALLOWED_AD_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;
export const MAX_AD_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const AD_PLACEMENT_LABELS: Record<AdPlacement, string> = {
  homepage_banner: 'Homepage Banner',
  sidebar: 'Sidebar Ad',
  in_feed: 'In-Feed Ad',
  sponsored_job: 'Sponsored Job',
  career_news: 'Career News Ad',
};

export const AD_DEVICE_LABELS: Record<AdDeviceTarget, string> = {
  both: 'Desktop & Mobile',
  desktop: 'Desktop Only',
  mobile: 'Mobile Only',
};

export function validateAdImageFile(file: File): { valid: boolean; error?: string } {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_AD_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = ALLOWED_AD_MIME_TYPES.includes(
    file.type as (typeof ALLOWED_AD_MIME_TYPES)[number]
  );

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: 'Unsupported image format. Upload a PNG, JPG, JPEG, or WebP file.',
    };
  }

  if (file.size <= 0) {
    return { valid: false, error: 'The selected image file appears to be empty.' };
  }

  if (file.size > MAX_AD_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image file exceeds the 5 MB maximum upload limit.',
    };
  }

  return { valid: true };
}

export function sanitizeAdStorageFileName(fileName: string): string {
  const base = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${Date.now()}-${base || 'ad-creative.png'}`;
}

export function validateDestinationUrl(rawUrl: string): {
  valid: boolean;
  normalizedUrl?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Destination URL is required.' };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        error: 'Destination URL must begin with https:// or http://.',
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        error: 'Enter a valid domain name for the destination URL.',
      };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return {
      valid: false,
      error: 'Enter a valid URL (e.g. https://employer.co.ug/careers).',
    };
  }
}

export function validateAdSchedule(
  startsAt: string,
  expiresAt: string
): { valid: boolean; error?: string } {
  if (!startsAt || !expiresAt) {
    return { valid: false, error: 'Both start date and expiry date are required.' };
  }
  const startMs = new Date(startsAt).getTime();
  const expiryMs = new Date(expiresAt).getTime();

  if (Number.isNaN(startMs) || Number.isNaN(expiryMs)) {
    return { valid: false, error: 'Provide valid start and expiry timestamps.' };
  }

  if (expiryMs <= startMs) {
    return {
      valid: false,
      error: 'Expiry date must be later than the start date.',
    };
  }

  return { valid: true };
}

export function isAdExpired(ad: Advertisement, now: Date = new Date()): boolean {
  const expiry = new Date(ad.expiresAt).getTime();
  if (Number.isNaN(expiry)) return true;
  return expiry <= now.getTime();
}

export function isAdScheduledForFuture(ad: Advertisement, now: Date = new Date()): boolean {
  const start = new Date(ad.startsAt).getTime();
  if (Number.isNaN(start)) return false;
  return start > now.getTime();
}

export function isAdCurrentlyActive(ad: Advertisement, now: Date = new Date()): boolean {
  if (ad.status !== 'active') return false;
  const nowMs = now.getTime();
  const startMs = new Date(ad.startsAt).getTime();
  const expiryMs = new Date(ad.expiresAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(expiryMs)) return false;
  return startMs <= nowMs && expiryMs > nowMs;
}

export function computeCtrPercent(impressions: number, clicks: number): string {
  if (impressions <= 0) return '0.00%';
  return `${((clicks / impressions) * 100).toFixed(2)}%`;
}
