import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AdPlacement, Advertisement } from '../types/database';
import { ADS_UPDATED_EVENT, adService } from '../services/adService';
import { isAdCurrentlyActive, validateDestinationUrl } from '../services/adValidation';
import { ResilientImage } from './ResilientImage';

interface AdCardRendererProps {
  ad: Advertisement;
  placement: AdPlacement;
  isPreview?: boolean;
  onAdClick?: () => void;
}

export const AdPreviewCard: React.FC<AdCardRendererProps> = ({
  ad,
  placement,
  isPreview = false,
  onAdClick,
}) => {
  const urlValidation = validateDestinationUrl(ad.destinationUrl);
  const safeHref = urlValidation.valid && urlValidation.normalizedUrl ? urlValidation.normalizedUrl : '#';
  const labelText = placement === 'sponsored_job' ? 'Sponsored' : 'Advertisement';

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isPreview || safeHref === '#') {
      e.preventDefault();
      return;
    }
    onAdClick?.();
  };

  if (placement === 'homepage_banner') {
    return (
      <a
        href={safeHref}
        target={isPreview ? undefined : '_blank'}
        rel={isPreview ? undefined : 'noopener noreferrer sponsored'}
        onClick={handleLinkClick}
        className="group block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-150"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 aspect-[16/9] md:aspect-auto md:min-h-[180px] bg-slate-100 overflow-hidden">
            <ResilientImage
              src={ad.imageUrl}
              alt={`${ad.title} — ${ad.advertiserName}`}
              className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-200"
              fallbackTitle={ad.advertiserName}
            />
          </div>
          <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-[#102A43] uppercase tracking-wider">
                  {labelText}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-600">{ad.advertiserName}</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#102A43] group-hover:text-[#08A66A] transition-colors mt-1.5 leading-snug">
                {ad.title}
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed line-clamp-2">
                {ad.description}
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-500 truncate max-w-[65%]">
                {safeHref !== '#' ? new URL(safeHref).hostname : 'Destination URL'}
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#08A66A] whitespace-nowrap">
                Learn More
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </div>
        </div>
      </a>
    );
  }

  if (placement === 'sidebar') {
    return (
      <a
        href={safeHref}
        target={isPreview ? undefined : '_blank'}
        rel={isPreview ? undefined : 'noopener noreferrer sponsored'}
        onClick={handleLinkClick}
        className="group block bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md hover:border-slate-300 transition-all duration-150"
      >
        <div className="aspect-[16/10] w-full bg-slate-100 overflow-hidden">
          <ResilientImage
            src={ad.imageUrl}
            alt={`${ad.title} — ${ad.advertiserName}`}
            className="w-full h-full object-cover"
            fallbackTitle={ad.advertiserName}
          />
        </div>
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="font-semibold text-[#102A43] uppercase tracking-wider">
              {labelText}
            </span>
            <span className="truncate">{ad.advertiserName}</span>
          </div>
          <h3 className="text-sm font-bold text-[#102A43] group-hover:text-[#08A66A] transition-colors leading-snug">
            {ad.title}
          </h3>
          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{ad.description}</p>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#08A66A] pt-1">
            Visit Advertiser
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </a>
    );
  }

  if (placement === 'career_news') {
    return (
      <a
        href={safeHref}
        target={isPreview ? undefined : '_blank'}
        rel={isPreview ? undefined : 'noopener noreferrer sponsored'}
        onClick={handleLinkClick}
        className="group block bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md hover:border-slate-300 transition-all duration-150"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="sm:col-span-4 aspect-[16/10] sm:aspect-auto bg-slate-100 overflow-hidden">
            <ResilientImage
              src={ad.imageUrl}
              alt={`${ad.title} — ${ad.advertiserName}`}
              className="w-full h-full object-cover"
              fallbackTitle={ad.advertiserName}
            />
          </div>
          <div className="sm:col-span-8 p-5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-[#102A43] uppercase tracking-wider">
                  {labelText}
                </span>
                <span aria-hidden="true">·</span>
                <span>{ad.advertiserName}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#102A43] group-hover:text-[#08A66A] transition-colors mt-1">
                {ad.title}
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                {ad.description}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#08A66A]">
              Explore Partner Resource
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </a>
    );
  }

  // in_feed or sponsored_job
  return (
    <a
      href={safeHref}
      target={isPreview ? undefined : '_blank'}
      rel={isPreview ? undefined : 'noopener noreferrer sponsored'}
      onClick={handleLinkClick}
      className="group block bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md hover:border-slate-300 transition-all duration-150"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-full sm:w-28 h-36 sm:h-20 rounded-lg overflow-hidden bg-slate-100 shrink-0">
          <ResilientImage
            src={ad.imageUrl}
            alt={`${ad.title} — ${ad.advertiserName}`}
            className="w-full h-full object-cover"
            fallbackTitle={ad.advertiserName}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
            <span className="font-semibold text-[#102A43] uppercase tracking-wider">
              {labelText}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-600">{ad.advertiserName}</span>
          </div>
          <h3 className="text-base font-bold text-[#102A43] group-hover:text-[#08A66A] transition-colors leading-snug">
            {ad.title}
          </h3>
          <p className="text-sm text-slate-600 mt-1 line-clamp-2 leading-relaxed">
            {ad.description}
          </p>
        </div>

        <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
          <span className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#EAF8F2] text-[#08A66A] group-hover:bg-[#08A66A] group-hover:text-white text-xs font-semibold transition-colors whitespace-nowrap">
            {placement === 'sponsored_job' ? 'View Opportunity' : 'Learn More'}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </a>
  );
};

interface AdSlotProps {
  placement: AdPlacement;
  className?: string;
}

export const AdSlot: React.FC<AdSlotProps> = ({ placement, className = '' }) => {
  const [device, setDevice] = useState<'desktop' | 'mobile'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop'
  );
  const [ads, setAds] = useState<Advertisement[]>([]);
  const trackedImpressions = useRef<Set<string>>(new Set());

  useEffect(() => {
    const onResize = () => {
      setDevice(window.innerWidth < 768 ? 'mobile' : 'desktop');
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const matching = await adService.fetchActiveAdsForPlacement(placement, device);
      if (active) {
        setAds(matching);
      }
    };

    load();

    const handleAdsChange = () => {
      load();
    };
    window.addEventListener(ADS_UPDATED_EVENT, handleAdsChange);

    // Periodically re-evaluate active ads so expired campaigns drop immediately
    const interval = window.setInterval(() => {
      setAds((prev) => prev.filter((ad) => isAdCurrentlyActive(ad)));
    }, 30000);

    return () => {
      active = false;
      window.removeEventListener(ADS_UPDATED_EVENT, handleAdsChange);
      window.clearInterval(interval);
    };
  }, [placement, device]);

  const activeAd = ads.find((ad) => isAdCurrentlyActive(ad));

  useEffect(() => {
    if (!activeAd) return;
    const key = `${activeAd.id}:${placement}:${device}`;
    if (trackedImpressions.current.has(key)) return;
    trackedImpressions.current.add(key);
    adService.recordImpression(activeAd.id, placement, device);
  }, [activeAd, placement, device]);

  if (!activeAd) {
    return null;
  }

  return (
    <div className={className} data-ad-placement={placement}>
      <AdPreviewCard
        ad={activeAd}
        placement={placement}
        onAdClick={() => adService.recordClick(activeAd.id, placement, device)}
      />
    </div>
  );
};
