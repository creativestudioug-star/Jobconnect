import React, { useEffect, useId, useRef, useState } from 'react';
import { Film, Loader2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

export const AD_VIDEO_PLAY_EVENT = 'jobconnect:ad-video-play';

interface AdVideoPlayDetail {
  playerId: string;
  priority: 'popup' | 'banner';
}

interface AdVideoPlayerProps {
  src: string;
  posterUrl?: string;
  title: string;
  advertiserName: string;
  autoPlay?: boolean;
  loop?: boolean;
  playbackPriority?: 'popup' | 'banner';
  variant?: 'popup' | 'banner' | 'rail';
  compactMobile?: boolean;
  isPreview?: boolean;
  onVideoEnded?: () => void;
}

export const AdVideoPlayer: React.FC<AdVideoPlayerProps> = ({
  src,
  posterUrl,
  title,
  advertiserName,
  autoPlay = true,
  loop = false,
  playbackPriority = 'banner',
  variant = 'popup',
  compactMobile = false,
  isPreview = false,
  onVideoEnded,
}) => {
  const playerId = useId();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const userPausedRef = useRef(false);
  const onEndedRef = useRef(onVideoEnded);
  onEndedRef.current = onVideoEnded;

  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasEnded, setHasEnded] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  // Reset error/loading state only when the video source URL changes
  useEffect(() => {
    userPausedRef.current = false;
    setIsMuted(true);
    setIsPlaying(false);
    setIsLoading(true);
    setHasEnded(false);
    setVideoFailed(false);
    setIsPortrait(false);
  }, [src]);

  // Coordinate active playback across all AdVideoPlayer instances so only one plays at a time
  useEffect(() => {
    const handleOtherVideoPlay = (e: Event) => {
      const detail = (e as CustomEvent<AdVideoPlayDetail>).detail;
      if (!detail || detail.playerId === playerId) return;

      const el = videoRef.current;
      if (!el) return;

      // Higher-priority popup or newer playback pauses any other active video
      if (detail.priority === 'popup' || playbackPriority === 'banner') {
        el.pause();
        setIsPlaying(false);
      }
    };

    window.addEventListener(AD_VIDEO_PLAY_EVENT, handleOtherVideoPlay);
    return () => window.removeEventListener(AD_VIDEO_PLAY_EVENT, handleOtherVideoPlay);
  }, [playbackPriority, playerId]);

  // Autoplay when visible, pause when tab hides, and release video decoder resources on unmount/switch
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !src) return;

    const attemptPlay = async () => {
      if (!autoPlay || userPausedRef.current) return;
      if (document.visibilityState !== 'visible') return;
      try {
        el.muted = true;
        await el.play();
        setIsPlaying(true);
        window.dispatchEvent(
          new CustomEvent<AdVideoPlayDetail>(AD_VIDEO_PLAY_EVENT, {
            detail: { playerId, priority: playbackPriority },
          })
        );
      } catch {
        setIsPlaying(false);
      }
    };

    if (autoPlay) {
      void attemptPlay();
    }

    const handleVisibility = () => {
      if (!videoRef.current) return;
      if (document.visibilityState !== 'visible') {
        videoRef.current.pause();
        setIsPlaying(false);
      } else if (autoPlay && !userPausedRef.current && !videoRef.current.ended) {
        void videoRef.current.play().catch(() => undefined);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      el.pause();
      el.removeAttribute('src');
      el.load();
    };
  }, [autoPlay, playbackPriority, playerId, src]);

  const handleToggleMute = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    const nextMuted = !isMuted;
    el.muted = nextMuted;
    setIsMuted(nextMuted);

    // If user unmutes while paused (e.g. in preview), start playback cleanly
    if (!nextMuted && el.paused && !el.ended) {
      userPausedRef.current = false;
      void el.play().catch(() => undefined);
    }
  };

  const handleTogglePlay = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;

    if (el.ended || hasEnded) {
      userPausedRef.current = false;
      setHasEnded(false);
      el.currentTime = 0;
      void el.play().catch(() => undefined);
      return;
    }

    if (el.paused) {
      userPausedRef.current = false;
      void el
        .play()
        .then(() => {
          setIsPlaying(true);
          window.dispatchEvent(
            new CustomEvent<AdVideoPlayDetail>(AD_VIDEO_PLAY_EVENT, {
              detail: { playerId, priority: playbackPriority },
            })
          );
        })
        .catch(() => undefined);
    } else {
      userPausedRef.current = true;
      el.pause();
      setIsPlaying(false);
    }
  };

  const containerSizeClass =
    variant === 'popup'
      ? isPortrait
        ? 'w-full h-[320px] sm:h-[380px] max-h-[50vh]'
        : 'w-full aspect-[16/9] max-h-[48vh]'
      : variant === 'rail'
        ? isPortrait
          ? 'w-full aspect-[3/4] max-h-[280px]'
          : 'w-full aspect-[4/3]'
        : compactMobile
          ? isPortrait
            ? 'w-full h-full min-h-[88px] sm:h-[180px]'
            : 'w-full h-full min-h-[88px] sm:min-h-[148px]'
          : isPortrait
            ? 'w-full h-[210px] sm:h-[180px]'
            : 'w-full aspect-[16/9] sm:aspect-auto sm:h-full sm:min-h-[148px]';

  return (
    <div
      className={`relative bg-[#00182D] overflow-hidden flex items-center justify-center ${containerSizeClass}`}
    >
      {!src ? (
        posterUrl ? (
          <div className="relative w-full h-full">
            <img
              src={posterUrl}
              alt={`${title} — ${advertiserName}`}
              className="w-full h-full object-contain bg-[#00182D]"
            />
            <div className="absolute inset-0 bg-[#00182D]/55 flex flex-col items-center justify-center gap-1.5 p-2 sm:p-4 text-center text-white">
              <Film className="w-5 h-5 sm:w-7 sm:h-7 text-[#00E879]" />
              <p className={`${compactMobile ? 'hidden sm:block' : ''} text-xs font-semibold`}>
                {isPreview ? 'Upload an MP4 or WebM video to preview playback' : 'Video ad loading...'}
              </p>
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 sm:gap-2 bg-gradient-to-br from-[#00182D] to-[#032542] text-white p-2 sm:p-5 text-center">
            <Film className="w-5 h-5 sm:w-8 sm:h-8 text-[#00E879]" />
            <p className={`${compactMobile ? 'hidden sm:block' : ''} text-sm font-semibold`}>{advertiserName}</p>
            <p className={`${compactMobile ? 'hidden sm:block' : ''} text-xs text-slate-300`}>
              {isPreview ? 'Upload an MP4 or WebM video to preview playback' : 'Video playback unavailable'}
            </p>
          </div>
        )
      ) : videoFailed ? (
        posterUrl ? (
          <div className="relative w-full h-full">
            <img
              src={posterUrl}
              alt={`${title} — ${advertiserName}`}
              className="w-full h-full object-contain bg-[#00182D]"
            />
            <div className="absolute inset-0 bg-[#00182D]/60 flex flex-col items-center justify-center gap-1.5 p-2 sm:p-4 text-center text-white">
              <Film className="w-5 h-5 sm:w-7 sm:h-7 text-[#00E879]" />
              <p className={`${compactMobile ? 'hidden sm:block' : ''} text-xs font-semibold`}>Video unavailable · Tap to open offer</p>
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 sm:gap-2 bg-gradient-to-br from-[#00182D] to-[#032542] text-white p-2 sm:p-5 text-center">
            <Film className="w-5 h-5 sm:w-8 sm:h-8 text-[#00E879]" />
            <p className={`${compactMobile ? 'hidden sm:block' : ''} text-sm font-semibold`}>{advertiserName}</p>
            <p className={`${compactMobile ? 'hidden sm:block' : ''} text-xs text-slate-300`}>Video playback unavailable · Tap to learn more</p>
          </div>
        )
      ) : (
        <>
          <video
            ref={videoRef}
            src={src}
            poster={posterUrl || undefined}
            muted={isMuted}
            loop={loop}
            playsInline
            preload={isPreview ? 'metadata' : 'auto'}
            onLoadStart={() => setIsLoading(true)}
            onWaiting={() => setIsLoading(true)}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth > 0 && v.videoHeight > 0) {
                setIsPortrait(v.videoHeight > v.videoWidth);
              }
            }}
            onCanPlay={() => setIsLoading(false)}
            onPlaying={() => {
              setIsLoading(false);
              setHasEnded(false);
              setIsPlaying(true);
              window.dispatchEvent(
                new CustomEvent<AdVideoPlayDetail>(AD_VIDEO_PLAY_EVENT, {
                  detail: { playerId, priority: playbackPriority },
                })
              );
            }}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              setHasEnded(true);
              onEndedRef.current?.();
            }}
            onError={() => {
              setIsLoading(false);
              setVideoFailed(true);
            }}
            className={`w-full h-full ${compactMobile ? 'object-cover sm:object-contain' : 'object-contain'} bg-[#00182D]`}
          />

          {/* Buffering / Loading Indicator */}
          {isLoading && (
            <div
              role="status"
              className="absolute inset-0 flex items-center justify-center bg-[#00182D]/45 pointer-events-none"
              aria-label="Loading video"
            >
              <div className="inline-flex items-center gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-[#00182D]/90 text-white text-xs font-semibold border border-white/15">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00E879]" />
                <span className={compactMobile ? 'hidden sm:inline' : ''}>Loading video...</span>
              </div>
            </div>
          )}

          {/* Isolated Video Controls (Play/Pause & Mute/Unmute) — Never trigger parent ad link */}
          <div
            className={`absolute z-20 flex items-center ${
              variant === 'rail'
                ? 'bottom-2 right-2 gap-1.5'
                : compactMobile
                  ? 'bottom-1.5 right-1.5 sm:bottom-2.5 sm:right-2.5 gap-1 sm:gap-1.5'
                  : 'bottom-2.5 right-2.5 gap-1.5'
            }`}
          >
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={hasEnded ? 'Replay video' : isPlaying ? 'Pause video' : 'Play video'}
              className={`inline-flex items-center justify-center gap-1 rounded-lg bg-[#00182D]/85 hover:bg-[#00182D] text-white text-[11px] font-semibold border border-white/20 backdrop-blur-xs transition-colors cursor-pointer ${
                variant === 'rail'
                  ? 'min-h-[34px] min-w-[34px] px-2 py-1'
                  : compactMobile
                    ? 'min-h-[28px] min-w-[28px] sm:min-h-[34px] sm:min-w-[34px] px-1.5 sm:px-2.5 py-1'
                    : 'min-h-[34px] min-w-[34px] px-2.5 py-1'
              }`}
            >
              {hasEnded ? (
                <>
                  <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#00E879]" />
                  {variant !== 'rail' && (
                    <span className={compactMobile ? 'hidden sm:inline' : ''}>Replay</span>
                  )}
                </>
              ) : isPlaying ? (
                <>
                  <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  {variant !== 'rail' && <span className="hidden sm:inline">Pause</span>}
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#00E879]" />
                  {variant !== 'rail' && (
                    <span className={compactMobile ? 'hidden sm:inline' : ''}>Play</span>
                  )}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute video sound' : 'Mute video sound'}
              aria-pressed={!isMuted}
              className={`inline-flex items-center justify-center gap-1 rounded-lg bg-[#00182D]/85 hover:bg-[#00182D] text-white text-[11px] font-semibold border border-white/20 backdrop-blur-xs transition-colors cursor-pointer ${
                variant === 'rail'
                  ? 'min-h-[34px] min-w-[34px] px-2 py-1'
                  : compactMobile
                    ? 'min-h-[28px] min-w-[28px] sm:min-h-[34px] sm:min-w-[34px] px-1.5 sm:px-2.5 py-1'
                    : 'min-h-[34px] min-w-[34px] px-2.5 py-1'
              }`}
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-300" />
                  {variant !== 'rail' && (
                    <span className={compactMobile ? 'hidden sm:inline' : ''}>Unmute</span>
                  )}
                </>
              ) : (
                <>
                  <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#00E879]" />
                  {variant !== 'rail' && (
                    <span className={compactMobile ? 'hidden sm:inline' : ''}>Sound On</span>
                  )}
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
