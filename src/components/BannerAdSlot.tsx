import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Advertisement } from '../types/database';
import { useApp } from '../context/AppContext';
import { ADS_UPDATED_EVENT, adService } from '../services/adService';
import {
  detectAdMediaTypeFromUrl,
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
  isPreview?: boolean;
  loopVideo?: boolean;
  onAdClick?: () => void;
  onVideoEnded?: () => void;
}

export const BannerAdCard: React.FC<BannerAdCardProps> = ({
  ad,
  isPreview = false,
  loopVideo = false,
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

  return (
    <div className="relative group w-full bg-white rounded-xl border border-slate-200/90 hover:border-[#00E879] shadow-xs hover:shadow-md transition-all overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-stretch">
        {/* Media Slot: Live HTML5 Video Player (with isolated z-20 controls) or Image */}
        <div className="w-full sm:w-56 md:w-68 bg-[#00182D] overflow-hidden shrink-0">
          {resolvedMediaType === 'video' ? (
            <AdVideoPlayer
              src={ad.imageUrl}
              posterUrl={ad.posterUrl}
              title={ad.title}
              advertiserName={ad.advertiserName}
              autoPlay={true}
              loop={loopVideo || isPreview}
              playbackPriority="banner"
              variant="banner"
              isPreview={isPreview}
              onVideoEnded={onVideoEnded}
            />
          ) : (
            <div className="w-full aspect-[16/9] sm:aspect-auto sm:h-full sm:min-h-[140px]">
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
          className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#00E879] after:absolute after:inset-0 after:z-10"
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-[11px] min-w-0">
              <span className="font-bold uppercase tracking-wider text-[#00182D] bg-[#EAF0F4] px-2 py-0.5 rounded shrink-0">
                Sponsored
              </span>
              <span className="font-medium text-slate-600 truncate">{ad.advertiserName}</span>
            </div>

            <h3 className="font-display text-base sm:text-lg font-bold text-[#00182D] leading-snug group-hover:text-[#032542] transition-colors line-clamp-2">
              {ad.title}
            </h3>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
              {ad.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-500 truncate">{destinationHost}</span>
            <span className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#00E879] group-hover:bg-[#00D16D] text-[#00182D] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0">
              <span>{ad.ctaLabel || 'Learn More'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </a>
      </div>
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
