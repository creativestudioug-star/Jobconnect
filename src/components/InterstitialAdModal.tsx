import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Film } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Advertisement } from '../types/database';
import { validateDestinationUrl } from '../services/adValidation';
import { ResilientImage } from './ResilientImage';

export const AD_COUNTDOWN_SECONDS = 10;

interface InterstitialAdCardProps {
  ad: Advertisement;
  isPreview?: boolean;
  countdownSeconds?: number;
  onClose?: () => void;
  onCtaClick?: () => void;
}

export const InterstitialAdCard: React.FC<InterstitialAdCardProps> = ({
  ad,
  isPreview = false,
  countdownSeconds = 0,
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

  const isCloseLocked = !isPreview && countdownSeconds > 0;

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isPreview || safeHref === '#') {
      e.preventDefault();
      return;
    }
    onCtaClick?.();
  };

  const handleCloseButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isCloseLocked) return;
    onClose?.();
  };

  return (
    <div className="relative group bg-white rounded-2xl border border-slate-200 hover:border-[#00E879] shadow-2xl hover:shadow-[0_24px_60px_-12px_rgba(0,24,45,0.45)] transition-all w-full overflow-hidden flex flex-col">
      {/* Top Sponsored Bar + Countdown / Close Control (Isolated from card link) */}
      <div className="px-3.5 sm:px-6 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-white">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 text-xs pointer-events-none">
          <span className="font-bold text-[#00182D] uppercase tracking-wider shrink-0">
            Sponsored
          </span>
          <span className="text-slate-300 shrink-0" aria-hidden="true">
            ·
          </span>
          <span className="font-medium text-slate-600 truncate">{ad.advertiserName}</span>
        </div>

        <button
          type="button"
          disabled={isCloseLocked}
          aria-disabled={isCloseLocked}
          onClick={handleCloseButtonClick}
          aria-label={isCloseLocked ? `Close advertisement in ${countdownSeconds} seconds` : 'Close advertisement'}
          className={`relative z-20 inline-flex items-center justify-center min-h-[40px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E879] ${
            isCloseLocked
              ? 'bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed'
              : 'bg-[#00182D] hover:bg-[#032542] text-white cursor-pointer shadow-xs'
          }`}
        >
          {isCloseLocked ? `Close in ${countdownSeconds}s` : '✕ Close Ad'}
        </button>
      </div>

      {/* Stretched Full-Card Destination Link */}
      <a
        href={safeHref}
        target={isPreview ? undefined : '_blank'}
        rel={isPreview ? undefined : 'noopener noreferrer sponsored'}
        onClick={handleLinkClick}
        aria-label={`${ad.title} — Sponsored by ${ad.advertiserName}. ${ad.ctaLabel || 'Learn More'}`}
        className="block cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#00E879] after:absolute after:inset-0 after:z-10"
      >
        {/* Media Area: Supports Image or Video */}
        <div className="relative w-full aspect-[16/9] bg-[#00182D] overflow-hidden">
          {ad.mediaType === 'video' ? (
            videoFailed ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#00182D] to-[#032542] text-white p-6 text-center">
                <Film className="w-8 h-8 text-[#00E879]" />
                <p className="text-sm font-semibold">{ad.advertiserName}</p>
                <p className="text-xs text-slate-300">Video preview unavailable</p>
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
              className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-300"
              fallbackTitle={ad.advertiserName}
            />
          )}
        </div>

        {/* Copy & Visual Call-To-Action */}
        <div className="p-4 sm:p-6 space-y-4">
          <div className="space-y-2">
            <h2
              id={isPreview ? undefined : 'interstitial-ad-title'}
              className="font-display text-base sm:text-xl font-bold text-[#00182D] leading-snug group-hover:text-[#032542] transition-colors"
            >
              {ad.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
              {ad.description}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <span className="text-xs text-slate-500 truncate">{destinationHost}</span>

            <span className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 sm:px-6 py-2.5 rounded-lg bg-[#00E879] group-hover:bg-[#00D16D] text-[#00182D] text-sm font-bold transition-colors whitespace-nowrap shrink-0">
              <span>{ad.ctaLabel || 'Learn More'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      </a>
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
  const [countdown, setCountdown] = useState<number>(0);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Start a clean 10-second countdown strictly when a popup ad opens (keyed by ad.id).
  // Re-renders never restart the timer, and intervals always clean up on close/unmount.
  useEffect(() => {
    if (!ad?.id) {
      setCountdown(0);
      return;
    }

    setCountdown(AD_COUNTDOWN_SECONDS);
    const intervalId = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [ad?.id]);

  // Allow Escape dismissal only once the 10s countdown reaches 0
  useEffect(() => {
    if (!ad) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && countdown === 0) {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ad, countdown]);

  return (
    <AnimatePresence>
      {ad && (
        <motion.div
          key={ad.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.05 : 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#00182D]/75 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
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
            className="w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg my-auto max-h-[92vh] overflow-y-auto rounded-2xl"
          >
            <InterstitialAdCard
              ad={ad}
              countdownSeconds={countdown}
              onClose={onClose}
              onCtaClick={onCtaClick}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

