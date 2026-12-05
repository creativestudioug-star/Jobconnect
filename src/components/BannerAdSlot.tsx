import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Film } from 'lucide-react';
import { Advertisement } from '../types/database';
import { useApp } from '../context/AppContext';
import { ADS_UPDATED_EVENT, adService } from '../services/adService';
import {
  resolveTargetPageFromPath,
  selectNextSequentialAd,
  validateDestinationUrl,
} from '../services/adValidation';
import { ResilientImage } from './ResilientImage';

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
  onAdClick?: () => void;
}

export const BannerAdCard: React.FC<BannerAdCardProps> = ({
  ad,
  isPreview = false,
  onAdClick,
}) => {
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
  }, [ad.id, ad.imageUrl, ad.mediaType]);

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

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isPreview || safeHref === '#') {
      e.preventDefault();
      return;
    }
    onAdClick?.();
  };

  return (
    <a
      href={safeHref}
      target={isPreview ? undefined : '_blank'}
      rel={isPreview ? undefined : 'noopener noreferrer sponsored'}
      onClick={handleLinkClick}
      aria-label={`${ad.title} — Sponsored by ${ad.advertiserName}. ${ad.ctaLabel || 'Learn More'}`}
      className="group block w-full bg-white rounded-xl border border-slate-200/90 hover:border-[#00E879] shadow-xs hover:shadow-md transition-all overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E879]"
    >
      <div className="flex flex-col sm:flex-row sm:items-stretch">
        {/* Media Thumbnail */}
        <div className="relative w-full sm:w-52 md:w-64 aspect-[16/9] sm:aspect-auto sm:min-h-[124px] bg-[#00182D] overflow-hidden shrink-0">
          {ad.mediaType === 'video' ? (
            videoFailed ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#00182D] text-white p-4 text-center">
                <Film className="w-6 h-6 text-[#00E879]" />
                <span className="text-xs font-semibold truncate max-w-full">
                  {ad.advertiserName}
                </span>
              </div>
            ) : (
              <video
                key={ad.imageUrl}
                src={ad.imageUrl}
                autoPlay={!isPreview}
                muted
                loop
                playsInline
                preload="metadata"
                onError={() => setVideoFailed(true)}
                className="w-full h-full object-cover bg-black pointer-events-none"
              />
            )
          ) : (
            <ResilientImage
              src={ad.imageUrl}
              alt={`${ad.title} — ${ad.advertiserName}`}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              fallbackTitle={ad.advertiserName}
            />
          )}
        </div>

        {/* Copy & CTA */}
        <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between gap-3">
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
        </div>
      </div>
    </a>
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
  const [activeBanner, setActiveBanner] = useState<Advertisement | null>(null);
  const recordedImpressionIdRef = useRef<string | null>(null);

  useEffect(() => {
    const onResize = () => {
      setDevice(window.innerWidth < 768 ? 'mobile' : 'desktop');
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const loadBanner = useCallback(async () => {
    const targetPage = resolveTargetPageFromPath(currentPath);
    if (!targetPage) {
      setActiveBanner(null);
      return;
    }

    const banners = await adService.fetchActiveBannerAds(device);
    if (banners.length === 0) {
      setActiveBanner(null);
      return;
    }

    const cycle = readBannerCycleState();
    const { ad: picked, nextShownCycleIds } = selectNextSequentialAd({
      ads: banners,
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
  }, [currentPath, device]);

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
