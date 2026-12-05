import {
  AdDeviceTarget,
  AdMediaType,
  AdPlacement,
  AdTargetPage,
  Advertisement,
} from '../types/database';

export const ALLOWED_AD_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const ALLOWED_AD_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;
export const MAX_AD_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_AD_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm'] as const;
export const ALLOWED_AD_VIDEO_EXTENSIONS = ['.mp4', '.webm'] as const;
export const MAX_AD_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_AD_MIME_TYPES = [
  ...ALLOWED_AD_IMAGE_MIME_TYPES,
  ...ALLOWED_AD_VIDEO_MIME_TYPES,
] as const;

export const AD_PLACEMENT_LABELS: Record<AdPlacement, string> = {
  interstitial: 'Timed Pop-Up Overlay',
  homepage_banner: 'Timed Pop-Up (Legacy Banner)',
  sidebar: 'Timed Pop-Up (Legacy Sidebar)',
  in_feed: 'Timed Pop-Up (Legacy In-Feed)',
  sponsored_job: 'Timed Pop-Up (Sponsored)',
  career_news: 'Timed Pop-Up (Career Advice)',
};

export const AD_DEVICE_LABELS: Record<AdDeviceTarget, string> = {
  both: 'Desktop & Mobile',
  desktop: 'Desktop Only',
  mobile: 'Mobile Only',
};

export const AD_TARGET_PAGE_LABELS: Record<AdTargetPage, string> = {
  all: 'All Eligible Public Pages',
  home: 'Homepage (/)',
  jobs: 'Browse Jobs (/jobs)',
  job_details: 'Job Details (/jobs/:id)',
  companies: 'Companies & Profiles (/companies)',
  career_advice: 'Career Advice (/career-advice)',
  about: 'About Us (/about)',
  contact: 'Contact Us (/contact)',
};

export const AD_PRIORITY_OPTIONS: Array<{ value: number; label: string; hint: string }> = [
  { value: 10, label: 'High Priority', hint: 'Shown first in rotation' },
  { value: 5, label: 'Normal Priority', hint: 'Standard campaign rotation' },
  { value: 1, label: 'Low Priority', hint: 'Shown when higher tiers cap out' },
];

export function getPriorityLabel(priority: number): string {
  if (priority >= 8) return 'High';
  if (priority >= 4) return 'Normal';
  return 'Low';
}

export function validateAdMediaFile(file: File): {
  valid: boolean;
  mediaType?: AdMediaType;
  error?: string;
} {
  const lowerName = file.name.toLowerCase();
  const isImageExt = ALLOWED_AD_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const isImageMime = ALLOWED_AD_IMAGE_MIME_TYPES.includes(
    file.type as (typeof ALLOWED_AD_IMAGE_MIME_TYPES)[number]
  );

  const isVideoExt = ALLOWED_AD_VIDEO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const isVideoMime = ALLOWED_AD_VIDEO_MIME_TYPES.includes(
    file.type as (typeof ALLOWED_AD_VIDEO_MIME_TYPES)[number]
  );

  if (file.size <= 0) {
    return { valid: false, error: 'The selected media file appears to be empty.' };
  }

  if (isImageExt && isImageMime) {
    if (file.size > MAX_AD_IMAGE_BYTES) {
      return {
        valid: false,
        error: 'Image file exceeds the 5 MB maximum upload limit.',
      };
    }
    return { valid: true, mediaType: 'image' };
  }

  if (isVideoExt && isVideoMime) {
    if (file.size > MAX_AD_VIDEO_BYTES) {
      return {
        valid: false,
        error: 'Video file exceeds the 25 MB maximum upload limit.',
      };
    }
    return { valid: true, mediaType: 'video' };
  }

  return {
    valid: false,
    error: 'Unsupported format. Upload an image (PNG, JPG, JPEG, WebP) or video (MP4, WebM).',
  };
}

export function validateAdImageFile(file: File): { valid: boolean; error?: string } {
  const res = validateAdMediaFile(file);
  if (!res.valid) return { valid: false, error: res.error };
  if (res.mediaType !== 'image') {
    return { valid: false, error: 'Upload a PNG, JPG, JPEG, or WebP image.' };
  }
  return { valid: true };
}

export function sanitizeAdStorageFileName(fileName: string): string {
  const base = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${Date.now()}-${base || 'ad-creative'}`;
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

export function validateAdDisplaySettings(
  initialDelaySeconds: number,
  repeatIntervalSeconds: number
): { valid: boolean; error?: string } {
  if (!Number.isFinite(initialDelaySeconds) || initialDelaySeconds < 5 || initialDelaySeconds > 3600) {
    return {
      valid: false,
      error: 'First advertisement delay must be between 5 and 3,600 seconds.',
    };
  }
  if (!Number.isFinite(repeatIntervalSeconds) || repeatIntervalSeconds < 15 || repeatIntervalSeconds > 7200) {
    return {
      valid: false,
      error: 'Repeat advertisement interval must be between 15 and 7,200 seconds.',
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

/**
 * Maps current SPA pathname to an eligible interstitial target page,
 * or returns `null` when the route is a restricted auth, checkout, or dashboard flow.
 */
export function resolveTargetPageFromPath(pathname: string): AdTargetPage | null {
  const clean = pathname.split('?')[0].replace(/\/+$/, '') || '/';

  // Strictly block advertisements on auth, recovery, and authenticated workspace/checkout routes
  if (
    clean === '/login' ||
    clean.startsWith('/register') ||
    clean === '/forgot-password' ||
    clean === '/reset-password' ||
    clean.startsWith('/dashboard') ||
    clean === '/wishlist' ||
    clean === '/profile' ||
    clean === '/post-job'
  ) {
    return null;
  }

  if (clean === '/') return 'home';
  if (clean === '/jobs') return 'jobs';
  if (clean.startsWith('/jobs/')) return 'job_details';
  if (clean === '/companies' || clean.startsWith('/companies/')) return 'companies';
  if (clean === '/career-advice') return 'career_advice';
  if (clean === '/about') return 'about';
  if (clean === '/contact') return 'contact';
  return null;
}

export function isAdEligibleForPage(ad: Advertisement, page: AdTargetPage): boolean {
  const targets = ad.targetPages && ad.targetPages.length > 0 ? ad.targetPages : ['all'];
  return targets.includes('all') || targets.includes(page);
}
