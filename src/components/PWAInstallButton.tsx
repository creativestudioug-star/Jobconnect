import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'button' | 'icon' | 'menu-row';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'button',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const label = isInstallable ? 'Install App' : 'Install on iOS';

  return (
    <>
      {variant === 'menu-row' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-[#00182D] hover:bg-[#F3F6F8] transition-colors ${className}`.trim()}
        >
          <span className="inline-flex items-center gap-2.5">
            <Download className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            <span>{label}</span>
          </span>
          <span className="text-xs font-medium text-slate-500">Add to home</span>
        </button>
      ) : variant === 'icon' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label={label}
          title={label}
          className={`min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 text-[#00182D] hover:bg-[#EAF0F4] transition-colors shrink-0 ${className}`.trim()}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00182D] text-xs font-semibold text-[#00182D] transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${className}`.trim()}
        >
          <Download className="w-4 h-4 text-[#047857]" aria-hidden="true" />
          <span>{label}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#00182D]/60 p-4 backdrop-blur-xs"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="ios-install-title" className="text-lg font-extrabold text-[#00182D]">
                Install JobConnect256
              </h2>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close installation guide"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#00182D]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="space-y-3 text-sm text-slate-700 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="font-bold text-[#047857] tabular-nums shrink-0">1.</span>
                <span>
                  Tap the <strong className="inline-flex items-center gap-1 font-semibold text-[#00182D]">Share <Share className="w-3.5 h-3.5" aria-hidden="true" /></strong> button in your Safari toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-bold text-[#047857] tabular-nums shrink-0">2.</span>
                <span>
                  Scroll down and tap <strong className="font-semibold text-[#00182D]">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-bold text-[#047857] tabular-nums shrink-0">3.</span>
                <span>
                  Tap <strong className="font-semibold text-[#00182D]">Add</strong> to launch JobConnect256 like an app.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#00182D] hover:bg-[#032542] text-white text-sm font-semibold transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
