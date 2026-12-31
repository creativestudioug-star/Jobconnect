import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Advertisement } from '../types/database';
import { useApp } from '../context/AppContext';
import { ADS_UPDATED_EVENT, adService } from '../services/adService';
import {
  detectAdMediaTypeFromUrl,
  isAdCurrentlyActive,
  isAdEligibleForPage,
  isPopupPlacement,
  resolveTargetPageFromPath,
  selectNextSequentialAd,
  validateDestinationUrl,
} from '../services/adValidation';
import { ResilientImage } from './ResilientImage';
import { AdVideoPlayer } from './AdVideoPlayer';

const BANNER_CYCLE_STORAGE_KEY = 'jobconnect_banner_cycle_v1';

interface BannerCycleState {
  lastShownAdId: string | null;
  shownCycleIds: string[];
}

function readBannerCycleState(): BannerCycleState {
  try {
    const raw = window.sessionStorage.getItem(BANNER_CYCLE_STORAGE_KEY);
    if (!raw) return { lastShownAdId: null, shownCycleIds: [] };
    const parsed = JSON.parse(raw) as Partial<BannerCycleState>;
    return {
      lastShownAdId: typeof parsed.lastShownAdId === 'string' ? parsed.lastShownAdId : null,
      shownCycleIds: Array.isArray(parsed.shownCycleIds)
        ? parsed.shownCycleIds.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return { lastShownAdId: null, shownCycleIds: [] };
  }
}

function writeBannerCycleState(state: BannerCycleState): void {
  try {
    window.sessionStorage.setItem(BANNER_CYCLE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

interface BannerAdCardProps {
  ad: Advertisement;
  variant?: 'banner' | 'rail';
  compactMobile?: boolean;
  isPreview?: boolean;
  loopVideo?: boolean;
  autoPlayVideo?: boolean;
  onAdClick?: () => void;
  onVideoEnded?: () => void;
}

export const BannerAdCard: React.FC<BannerAdCardProps> = ({
  ad,
  variant = 'banner',
  compactMobile = false,
  isPreview = false,
  loopVideo = false,
  autoPlayVideo = true,
  onAdClick,
  onVideoEnded,
}) => {
  const urlValidation = validateDestinationUrl(ad.destinationUrl);
  const safeHref =
    urlValidation.valid && urlValidation.normalizedUrl ? urlValidation.normalizedUrl : '#';

  let destinationHost = 'External Partner';
  if (safeHref !== '#') {
    try {
      destinationHost = new URL(safeHref).hostname.replace(/^www\./, '');
    } catch {
      destinationHost = 'External Partner';
    }
  }

  const resolvedMediaType =
    ad.mediaType === 'video' || detectAdMediaTypeFromUrl(ad.imageUrl) === 'video'
      ? 'video'
      : 'image';

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isPreview || safeHref === '#') {
      e.preventDefault();
      return;
    }
    onAdClick?.();
  };

  if (variant === 'rail') {
    return (
      <div className="relative group w-full bg-white rounded-xl border border-slate-200/90 hover:border-[#00E879] shadow-xs hover:shadow-md transition-all overflow-hidden">
        {/* Vertical Media Slot */}
        <div className="w-full bg-[#00182D] overflow-hidden">
          {resolvedMediaType === 'video' ? (
            <AdVideoPlayer
              src={ad.imageUrl}
              posterUrl={ad.posterUrl}
              title={ad.title}
              advertiserName={ad.advertiserName}
              autoPlay={autoPlayVideo}
              loop={loopVideo || isPreview}
              playbackPriority="banner"
              variant="rail"
              isPreview={isPreview}
              onVideoEnded={onVideoEnded}
            />
          ) : (
            <div className="w-full aspect-[4/5] overflow-hidden">
              <ResilientImage
                src={ad.imageUrl}
                alt={`${ad.title} — ${ad.advertiserName}`}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                fallbackTitle={ad.advertiserName}
              />
            </div>
          )}
        </div>

        {/* Stretched Clickable Body */}
        <a
          href={safeHref}
          target={isPreview ? undefined : '_blank'}
          rel={isPreview ? undefined : 'noopener noreferrer sponsored'}
          onClick={handleLinkClick}
          aria-label={`${ad.title} — Sponsored by ${ad.advertiserName}. ${ad.ctaLabel || 'Learn More'}`}
          className="block p-3.5 space-y-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#047857] after:absolute after:inset-0 after:z-10"
        >
          <div className="flex flex-col gap-1 min-w-0">
            <span className="self-start text-[10px] font-semibold uppercase tracking-wider text-[#00182D] bg-[#EAF0F4] px-1.5 py-0.5 rounded">
              Sponsored
            </span>
            <span className="text-[11px] font-medium text-slate-600 truncate">
              {ad.advertiserName}
            </span>
          </div>

          <h3 className="text-sm font-bold leading-snug text-[#00182D] group-hover:text-[#032542] transition-colors line-clamp-3">
            {ad.title}
          </h3>

          {ad.description && (
            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
              {ad.description}
            </p>
          )}

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="inline-flex w-full items-center justify-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#00E879] group-hover:bg-[#00D16D] text-[#00182D] text-xs font-semibold transition-colors">
              <span className="truncate">{ad.ctaLabel || 'Learn More'}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </span>
            <span className="block text-[10px] text-slate-500 truncate text-center">
              {destinationHost}
            </span>
          </div>
        </a>
      </div>
    );
  }

  return (
    <div className="relative group w-full bg-white rounded-xl border border-slate-200/90 hover:border-[#00E879] shadow-xs hover:shadow-md transition-all overflow-hidden">
      <div className={compactMobile ? 'flex flex-row items-stretch' : 'flex flex-col sm:flex-row sm:items-stretch'}>
        {/* Media Slot: Live HTML5 Video Player (with isolated z-20 controls) or Image */}
        <div
          className={
            compactMobile
              ? 'w-24 min-[360px]:w-28 sm:w-56 md:w-68 bg-[#00182D] overflow-hidden shrink-0'
              : 'w-full sm:w-56 md:w-68 bg-[#00182D] overflow-hidden shrink-0'
          }
        >
          {resolvedMediaType === 'video' ? (
            <AdVideoPlayer
              src={ad.imageUrl}
              posterUrl={ad.posterUrl}
              title={ad.title}
              advertiserName={ad.advertiserName}
              autoPlay={autoPlayVideo}
              loop={loopVideo || isPreview}
              playbackPriority="banner"
              variant="banner"
              compactMobile={compactMobile}
              isPreview={isPreview}
              onVideoEnded={onVideoEnded}
            />
          ) : (
            <div
              className={
                compactMobile
                  ? 'w-full h-full min-h-[88px] sm:min-h-[140px]'
                  : 'w-full aspect-[16/9] sm:aspect-auto sm:h-full sm:min-h-[140px]'
              }
            >
              <ResilientImage
                src={ad.imageUrl}
                alt={`${ad.title} — ${ad.advertiserName}`}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                fallbackTitle={ad.advertiserName}
              />
            </div>
          )}
        </div>

        {/* Stretched Clickable Body (after:inset-0 z-10 covers full card; z-20 controls remain isolated) */}
        <a
          href={safeHref}
          target={isPreview ? undefined : '_blank'}
          rel={isPreview ? undefined : 'noopener noreferrer sponsored'}
          onClick={handleLinkClick}
          aria-label={`${ad.title} — Sponsored by ${ad.advertiserName}. ${ad.ctaLabel || 'Learn More'}`}
          className={
            compactMobile
              ? 'flex-1 min-w-0 p-2.5 sm:p-5 flex flex-col justify-between gap-1.5 sm:gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#047857] after:absolute after:inset-0 after:z-10'
              : 'flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#047857] after:absolute after:inset-0 after:z-10'
          }
        >
          <div className={compactMobile ? 'space-y-1 sm:space-y-1.5 min-w-0' : 'space-y-1.5 min-w-0'}>
            <div className={compactMobile ? 'flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] min-w-0' : 'flex items-center gap-2 text-[11px] min-w-0'}>
              <span
                className={
                  compactMobile
                    ? 'font-semibold uppercase tracking-wider text-[#00182D] bg-[#EAF0F4] px-1.5 sm:px-2 py-0.5 rounded shrink-0'
                    : 'font-semibold uppercase tracking-wider text-[#00182D] bg-[#EAF0F4] px-2 py-0.5 rounded shrink-0'
                }
              >
                Sponsored
              </span>
              <span className="font-medium text-slate-600 truncate">{ad.advertiserName}</span>
            </div>

            <h3
              className={
                compactMobile
                  ? 'type-card-title text-[13px] sm:text-[17px] leading-snug text-[#00182D] group-hover:text-[#032542] transition-colors line-clamp-1 sm:line-clamp-2'
                  : 'type-card-title text-base sm:text-[17px] text-[#00182D] group-hover:text-[#032542] transition-colors line-clamp-2'
              }
            >
              {ad.title}
            </h3>

            <p
              className={
                compactMobile
                  ? 'hidden sm:block text-sm text-slate-600 leading-relaxed line-clamp-2'
                  : 'text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2'
              }
            >
              {ad.description}
            </p>
          </div>

          <div
            className={
              compactMobile
                ? 'flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pt-1 sm:pt-2 sm:border-t sm:border-slate-100'
                : 'flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100'
            }
          >
            <span className={compactMobile ? 'hidden sm:inline text-xs text-slate-500 truncate' : 'text-xs text-slate-500 truncate'}>
              {destinationHost}
            </span>
            <span
              className={
                compactMobile
                  ? 'inline-flex items-center gap-1 sm:gap-1.5 min-h-[28px] sm:min-h-[38px] px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-lg bg-[#00E879] group-hover:bg-[#00D16D] text-[#00182D] text-[11px] sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0'
                  : 'inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#00E879] group-hover:bg-[#00D16D] text-[#00182D] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0'
              }
            >
              <span>{ad.ctaLabel || 'Learn More'}</span>
              <ArrowUpRight className={compactMobile ? 'w-3 h-3 sm:w-4 sm:h-4' : 'w-4 h-4'} />
            </span>
          </div>
        </a>
      </div>
    </div>
  );
};

export function useEligibleBannerAds(): {
  ads: Advertisement[];
  device: 'desktop' | 'mobile';
  currentPath: string;
} {
  const { currentPath } = useApp();
  const [device, setDevice] = useState<'desktop' | 'mobile'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop'
  );
  const [ads, setAds] = useState<Advertisement[]>([]);

  useEffect(() => {
    const onResize = () => {
      setDevice(window.innerWidth < 768 ? 'mobile' : 'desktop');
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const loadAds = useCallback(async () => {
    const targetPage = resolveTargetPageFromPath(currentPath);
    if (!targetPage) {
      setAds([]);
      return;
    }

    const loaded = await adService.fetchActiveBannerAds(device);
    const now = new Date();
    const eligible = loaded
      .filter((ad) => !isPopupPlacement(ad.placement))
      .filter((ad) => isAdCurrentlyActive(ad, now))
      .filter((ad) => ad.deviceTarget === 'both' || ad.deviceTarget === device)
      .filter((ad) => isAdEligibleForPage(ad, targetPage))
      .sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        if (!Number.isNaN(timeDiff) && timeDiff !== 0) return timeDiff;
        return a.id.localeCompare(b.id);
      });

    setAds(eligible);
  }, [currentPath, device]);

  useEffect(() => {
    void loadAds();

    const handleAdsChange = () => {
      void loadAds();
    };
    window.addEventListener(ADS_UPDATED_EVENT, handleAdsChange);
    return () => {
      window.removeEventListener(ADS_UPDATED_EVENT, handleAdsChange);
    };
  }, [loadAds]);

  return { ads, device, currentPath };
}

interface ManagedBannerAdProps {
  ad: Advertisement;
  device: 'desktop' | 'mobile';
  currentPath: string;
  variant?: 'banner' | 'rail';
  compactMobile?: boolean;
  autoPlayVideo?: boolean;
  loopVideo?: boolean;
  className?: string;
  onVideoEnded?: () => void;
}

export const ManagedBannerAd: React.FC<ManagedBannerAdProps> = ({
  ad,
  device,
  currentPath,
  variant = 'banner',
  compactMobile = false,
  autoPlayVideo = true,
  loopVideo = true,
  className = '',
  onVideoEnded,
}) => {
  const recordedImpressionIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!ad.id) return;
    const key = `${ad.id}:${variant}`;
    if (recordedImpressionIdRef.current === key) return;
    recordedImpressionIdRef.current = key;

    void adService.recordImpression(ad.id, ad.placement, device, currentPath);
  }, [ad.id, ad.placement, currentPath, device, variant]);

  return (
    <div className={className}>
      <BannerAdCard
        ad={ad}
        variant={variant}
        compactMobile={compactMobile}
        autoPlayVideo={autoPlayVideo}
        loopVideo={loopVideo}
        onVideoEnded={onVideoEnded}
        onAdClick={() => {
          void adService.recordClick(ad.id, ad.placement, device, currentPath);
        }}
      />
    </div>
  );
};

interface BannerAdSlotProps {
  className?: string;
}

export const BannerAdSlot: React.FC<BannerAdSlotProps> = ({ className = '' }) => {
  const { currentPath } = useApp();
  const [device, setDevice] = useState<'desktop' | 'mobile'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop'
  );
  const [banners, setBanners] = useState<Advertisement[]>([]);
  const [activeBanner, setActiveBanner] = useState<Advertisement | null>(null);
  const recordedImpressionIdRef = useRef<string | null>(null);

  useEffect(() => {
    const onResize = () => {
      setDevice(window.innerWidth < 768 ? 'mobile' : 'desktop');
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const pickSequentialBanner = useCallback(
    (available: Advertisement[]) => {
      const targetPage = resolveTargetPageFromPath(currentPath);
      if (!targetPage || available.length === 0) {
        setActiveBanner(null);
        return;
      }

      const cycle = readBannerCycleState();
      const { ad: picked, nextShownCycleIds } = selectNextSequentialAd({
        ads: available,
        page: targetPage,
        device,
        placementKind: 'banner',
        shownCycleIds: cycle.shownCycleIds,
        lastShownAdId: cycle.lastShownAdId,
        now: new Date(),
      });

      if (!picked) {
        setActiveBanner(null);
        return;
      }

      writeBannerCycleState({
        lastShownAdId: picked.id,
        shownCycleIds: nextShownCycleIds,
      });
      setActiveBanner(picked);
    },
    [currentPath, device]
  );

  const loadBanner = useCallback(async () => {
    const targetPage = resolveTargetPageFromPath(currentPath);
    if (!targetPage) {
      setBanners([]);
      setActiveBanner(null);
      return;
    }

    const loaded = await adService.fetchActiveBannerAds(device);
    setBanners(loaded);
    pickSequentialBanner(loaded);
  }, [currentPath, device, pickSequentialBanner]);

  useEffect(() => {
    void loadBanner();

    const handleAdsChange = () => {
      void loadBanner();
    };
    window.addEventListener(ADS_UPDATED_EVENT, handleAdsChange);
    return () => {
      window.removeEventListener(ADS_UPDATED_EVENT, handleAdsChange);
    };
  }, [loadBanner]);

  useEffect(() => {
    if (!activeBanner?.id) return;
    if (recordedImpressionIdRef.current === activeBanner.id) return;
    recordedImpressionIdRef.current = activeBanner.id;

    void adService.recordImpression(
      activeBanner.id,
      activeBanner.placement,
      device,
      currentPath
    );
  }, [activeBanner?.id, activeBanner?.placement, currentPath, device]);

  if (!activeBanner) return null;

  return (
    <div className={className}>
      <BannerAdCard
        ad={activeBanner}
        loopVideo={banners.length <= 1}
        onVideoEnded={() => {
          if (banners.length > 1) {
            pickSequentialBanner(banners);
          }
        }}
        onAdClick={() => {
          void adService.recordClick(
            activeBanner.id,
            activeBanner.placement,
            device,
            currentPath
          );
        }}
      />
    </div>
  );
};
