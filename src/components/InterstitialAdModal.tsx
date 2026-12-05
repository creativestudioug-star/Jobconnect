import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Film, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Advertisement } from '../types/database';
import { validateDestinationUrl } from '../services/adValidation';
import { ResilientImage } from './ResilientImage';

interface InterstitialAdCardProps {
  ad: Advertisement;
  isPreview?: boolean;
  onClose?: () => void;
  onCtaClick?: () => void;
}

export const InterstitialAdCard: React.FC<InterstitialAdCardProps> = ({
  ad,
  isPreview = false,
  onClose,
  onCtaClick,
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
    onCtaClick?.();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full overflow-hidden flex flex-col">
      {/* Top Sponsored Bar + Clearly Visible Close Control */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-2 min-w-0 text-xs">
          <span className="font-bold text-[#102A43] uppercase tracking-wider shrink-0">
            Sponsored
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-medium text-slate-600 truncate">{ad.advertiserName}</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close advertisement"
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#102A43] text-xs font-semibold transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#08A66A]"
        >
          <span>Close</span>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Media Area: Supports Image or Video */}
      <div className="relative w-full aspect-[16/9] bg-[#102A43] overflow-hidden">
        {ad.mediaType === 'video' ? (
          videoFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#102A43] to-[#1D4066] text-white p-6 text-center">
              <Film className="w-8 h-8 text-[#08A66A]" />
              <p className="text-sm font-semibold">{ad.advertiserName}</p>
              <p className="text-xs text-slate-300">Video preview unavailable</p>
            </div>
          ) : (
            <video
              key={ad.imageUrl}
              src={ad.imageUrl}
              controls
              autoPlay={!isPreview}
              muted
              loop
              playsInline
              preload="metadata"
              onError={() => setVideoFailed(true)}
              className="w-full h-full object-cover bg-black"
            />
          )
        ) : (
          <ResilientImage
            src={ad.imageUrl}
            alt={`${ad.title} — ${ad.advertiserName}`}
            className="w-full h-full object-cover"
            fallbackTitle={ad.advertiserName}
          />
        )}
      </div>

      {/* Copy & Primary CTA */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="space-y-2">
          <h2
            id={isPreview ? undefined : 'interstitial-ad-title'}
            className="font-display text-lg sm:text-xl font-bold text-[#102A43] leading-snug"
          >
            {ad.title}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
            {ad.description}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs text-slate-500 truncate">{destinationHost}</span>

          <a
            href={safeHref}
            target={isPreview ? undefined : '_blank'}
            rel={isPreview ? undefined : 'noopener noreferrer sponsored'}
            onClick={handleLinkClick}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102A43]"
          >
            <span>{ad.ctaLabel || 'Learn More'}</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
};

interface InterstitialAdModalProps {
  ad: Advertisement | null;
  onClose: () => void;
  onCtaClick: () => void;
}

export const InterstitialAdModal: React.FC<InterstitialAdModalProps> = ({
  ad,
  onClose,
  onCtaClick,
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!ad) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ad, onClose]);

  return (
    <AnimatePresence>
      {ad && (
        <motion.div
          key={ad.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.05 : 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102A43]/70 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="interstitial-ad-title"
          data-ad-interstitial="true"
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: prefersReducedMotion ? 0.05 : 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg my-auto max-h-[92vh] overflow-y-auto rounded-2xl"
          >
            <InterstitialAdCard ad={ad} onClose={onClose} onCtaClick={onCtaClick} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
