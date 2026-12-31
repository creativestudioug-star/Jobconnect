import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(76px+env(safe-area-inset-bottom,0px))] md:bottom-4 left-4 right-4 sm:right-auto z-[70] inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl bg-[#00182D] text-white border border-amber-400/50 px-4 py-2.5 text-xs font-semibold shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
      <span>You are offline — showing cached content where available.</span>
    </div>
  );
};
