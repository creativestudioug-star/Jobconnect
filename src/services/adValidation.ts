import {
  AdDeviceTarget,
  AdMediaType,
  AdPlacement,
  AdTargetPage,
  Advertisement,
  ChannelBannersSettings,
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
  interstitial: 'Pop-Up Overlay (10s Countdown)',
  homepage_banner: 'Banner Advertisement',
  sidebar: 'Banner Advertisement (Sidebar)',
  in_feed: 'Banner Advertisement (In-Feed)',
  sponsored_job: 'Banner Advertisement (Sponsored)',
  career_news: 'Banner Advertisement (Career Advice)',
};

export const AD_TYPE_OPTIONS: Array<{ value: 'interstitial' | 'homepage_banner'; label: string; hint: string }> = [
  {
    value: 'interstitial',
    label: 'Popup Advertisement (10s Countdown)',
    hint: 'Timed full-screen overlay with 10s close countdown',
  },
  {
    value: 'homepage_banner',
    label: 'Banner Advertisement (Inline)',
    hint: 'Responsive sponsored banner displayed on public pages',
  },
];

export function isPopupPlacement(placement?: AdPlacement): boolean {
  return !placement || placement === 'interstitial';
}

export function getAdTypeLabel(placement?: AdPlacement): string {
  return isPopupPlacement(placement) ? 'Popup (10s)' : 'Banner';
}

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
  { value: 10, label: 'High Priority', hint: 'Shown first in sequential cycle' },
  { value: 5, label: 'Normal Priority', hint: 'Standard sequential rotation' },
  { value: 1, label: 'Low Priority', hint: 'Shown after higher priority ads' },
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

export function detectAdMediaTypeFromUrl(url?: string | null): AdMediaType {
  if (!url) return 'image';
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.mp4') || clean.endsWith('.webm')) {
    return 'video';
  }
  return 'image';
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
 * Maps current SPA pathname to an eligible public target page,
 * or returns `null` when the route is an authentication, registration, password reset,
 * or protected dashboard/employer/seeker workflow.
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
    clean === '/applications' ||
    clean === '/post-job' ||
    clean === '/manage-jobs' ||
    clean === '/applicants' ||
    clean === '/company-profile'
  ) {
    return null;
  }

  if (clean === '/' || clean === '/home') return 'home';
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

/**
 * Deterministic sequential round-robin selector.
 * Ensures every active eligible advertisement displays in order (A -> B -> C -> A...)
 * before repeating any advertisement in the cycle.
 */
export function selectNextSequentialAd(params: {
  ads: Advertisement[];
  page: AdTargetPage;
  device: 'desktop' | 'mobile';
  placementKind: 'popup' | 'banner';
  shownCycleIds: string[];
  lastShownAdId: string | null;
  dailyCounts?: Record<string, number>;
  now?: Date;
}): {
  ad: Advertisement | null;
  nextShownCycleIds: string[];
} {
  const {
    ads,
    page,
    device,
    placementKind,
    shownCycleIds,
    lastShownAdId,
    dailyCounts = {},
    now = new Date(),
  } = params;

  const eligible = ads
    .filter((ad) =>
      placementKind === 'popup'
        ? isPopupPlacement(ad.placement)
        : !isPopupPlacement(ad.placement)
    )
    .filter((ad) => isAdCurrentlyActive(ad, now))
    .filter((ad) => ad.deviceTarget === 'both' || ad.deviceTarget === device)
    .filter((ad) => isAdEligibleForPage(ad, page))
    .filter((ad) => (dailyCounts[ad.id] || 0) < (ad.maxImpressionsPerDay || 100))
    .sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (!Number.isNaN(timeDiff) && timeDiff !== 0) return timeDiff;
      return a.id.localeCompare(b.id);
    });

  if (eligible.length === 0) {
    return { ad: null, nextShownCycleIds: [] };
  }

  const eligibleIds = new Set(eligible.map((item) => item.id));
  const sanitizedShown = shownCycleIds.filter((id) => eligibleIds.has(id));
  const unshown = eligible.filter((item) => !sanitizedShown.includes(item.id));

  if (unshown.length > 0) {
    const picked = unshown[0];
    return {
      ad: picked,
      nextShownCycleIds: [...sanitizedShown, picked.id],
    };
  }

  // All eligible ads in the current cycle have been shown once; start a fresh cycle
  // avoiding repeating the immediately preceding ad back-to-back if >1 ads exist.
  const picked =
    eligible.length > 1 && lastShownAdId
      ? eligible.find((item) => item.id !== lastShownAdId) || eligible[0]
      : eligible[0];

  return {
    ad: picked,
    nextShownCycleIds: [picked.id],
  };
}

export function validateChannelBannersSettings(
  settings: Omit<ChannelBannersSettings, 'updatedAt'>
): {
  valid: boolean;
  error?: string;
  sanitized?: Omit<ChannelBannersSettings, 'updatedAt'>;
} {
  const interval = Math.round(Number(settings.intervalJobs));
  if (!Number.isFinite(interval) || interval < 3 || interval > 50) {
    return {
      valid: false,
      error: 'Placement interval must be between 3 and 50 job listings so banners never appear after every job.',
    };
  }

  const validateChannel = (
    name: string,
    ch: ChannelBannersSettings['whatsapp']
  ): { valid: boolean; error?: string; clean?: ChannelBannersSettings['whatsapp'] } => {
    const heading = (ch.heading || '').trim();
    const subheading = (ch.subheading || '').trim();
    const rawUrl = (ch.url || '').trim();

    if (heading.length < 2 || heading.length > 100) {
      return { valid: false, error: `${name} heading must be 2–100 characters.` };
    }
    if (subheading.length < 2 || subheading.length > 140) {
      return { valid: false, error: `${name} subheading must be 2–140 characters.` };
    }

    const urlCheck = validateDestinationUrl(rawUrl);
    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      return {
        valid: false,
        error: `${name} URL must be a valid https:// or http:// link.`,
      };
    }

    return {
      valid: true,
      clean: {
        enabled: Boolean(ch.enabled),
        heading,
        subheading,
        url: urlCheck.normalizedUrl,
      },
    };
  };

  const wa = validateChannel('WhatsApp channel', settings.whatsapp);
  if (!wa.valid || !wa.clean) return { valid: false, error: wa.error };

  const tg = validateChannel('Telegram channel', settings.telegram);
  if (!tg.valid || !tg.clean) return { valid: false, error: tg.error };

  return {
    valid: true,
    sanitized: {
      intervalJobs: interval,
      whatsapp: wa.clean,
      telegram: tg.clean,
    },
  };
}

