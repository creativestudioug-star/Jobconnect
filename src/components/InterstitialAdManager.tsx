import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ADS_UPDATED_EVENT,
  AD_SETTINGS_UPDATED_EVENT,
  DEFAULT_AD_SETTINGS,
  adService,
} from '../services/adService';
import {
  isAdCurrentlyActive,
  isAdEligibleForPage,
  resolveTargetPageFromPath,
} from '../services/adValidation';
import { AdDisplaySettings, AdTargetPage, Advertisement } from '../types/database';
import { InterstitialAdModal } from './InterstitialAdModal';

const SESSION_STORAGE_KEY = 'jobconnect_interstitial_session_v1';
const DAILY_CAPS_STORAGE_KEY = 'jobconnect_interstitial_daily_v1';

interface AdSessionState {
  activeElapsedMs: number;
  hasShownFirstAd: boolean;
  lastShownAdId: string | null;
  lastClosedAt: number;
}

interface DailyCapState {
  date: string;
  counts: Record<string, number>;
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readSessionState(): AdSessionState {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return {
        activeElapsedMs: 0,
        hasShownFirstAd: false,
        lastShownAdId: null,
        lastClosedAt: 0,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AdSessionState>;
    return {
      activeElapsedMs: Number(parsed.activeElapsedMs ?? 0) || 0,
      hasShownFirstAd: Boolean(parsed.hasShownFirstAd),
      lastShownAdId: typeof parsed.lastShownAdId === 'string' ? parsed.lastShownAdId : null,
      lastClosedAt: Number(parsed.lastClosedAt ?? 0) || 0,
    };
  } catch {
    return {
      activeElapsedMs: 0,
      hasShownFirstAd: false,
      lastShownAdId: null,
      lastClosedAt: 0,
    };
  }
}

function writeSessionState(state: AdSessionState): void {
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function readDailyCounts(): Record<string, number> {
  const today = getTodayDateKey();
  try {
    const raw = window.localStorage.getItem(DAILY_CAPS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<DailyCapState>;
    if (parsed.date !== today || !parsed.counts || typeof parsed.counts !== 'object') {
      return {};
    }
    return parsed.counts;
  } catch {
    return {};
  }
}

function incrementDailyCount(adId: string): void {
  const today = getTodayDateKey();
  const current = readDailyCounts();
  const next: DailyCapState = {
    date: today,
    counts: {
      ...current,
      [adId]: (current[adId] || 0) + 1,
    },
  };
  try {
    window.localStorage.setItem(DAILY_CAPS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function isAnyBlockingModalOpen(): boolean {
  const dialogs = document.querySelectorAll('[role="dialog"]');
  for (const el of dialogs) {
    if (!el.hasAttribute('data-ad-interstitial')) {
      return true;
    }
  }
  return false;
}

export const InterstitialAdManager: React.FC = () => {
  const { currentPath } = useApp();

  const [device, setDevice] = useState<'desktop' | 'mobile'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop'
  );
  const [settings, setSettings] = useState<AdDisplaySettings>(DEFAULT_AD_SETTINGS);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [activeAd, setActiveAd] = useState<Advertisement | null>(null);

  const sessionRef = useRef<AdSessionState>(
    typeof window !== 'undefined'
      ? readSessionState()
      : { activeElapsedMs: 0, hasShownFirstAd: false, lastShownAdId: null, lastClosedAt: 0 }
  );
  const lastInputAtRef = useRef<number>(0);
  const lastBlockingModalAtRef = useRef<number>(0);
  const lastRestrictedAtRef = useRef<number>(0);
  const lastTickAtRef = useRef<number>(Date.now());
  const activeAdRef = useRef<Advertisement | null>(null);
  const targetPageRef = useRef<AdTargetPage | null>(resolveTargetPageFromPath(currentPath));
  const currentPathRef = useRef<string>(currentPath);
  const adsRef = useRef<Advertisement[]>(ads);
  const settingsRef = useRef<AdDisplaySettings>(settings);
  const deviceRef = useRef<'desktop' | 'mobile'>(device);

  activeAdRef.current = activeAd;
  adsRef.current = ads;
  settingsRef.current = settings;
  deviceRef.current = device;
  currentPathRef.current = currentPath;

  const currentTargetPage = resolveTargetPageFromPath(currentPath);
  targetPageRef.current = currentTargetPage;

  // Track responsive breakpoint
  useEffect(() => {
    const onResize = () => {
      setDevice(window.innerWidth < 768 ? 'mobile' : 'desktop');
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Track recent typing activity so pop-ups never interrupt active searches or form input
  useEffect(() => {
    const markTyping = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        lastInputAtRef.current = Date.now();
      }
    };
    window.addEventListener('input', markTyping, true);
    window.addEventListener('keydown', markTyping, true);
    return () => {
      window.removeEventListener('input', markTyping, true);
      window.removeEventListener('keydown', markTyping, true);
    };
  }, []);

  // Load settings & eligible ads from Supabase
  const loadCampaignData = useCallback(async () => {
    const [loadedSettings, loadedAds] = await Promise.all([
      adService.fetchAdSettings(),
      adService.fetchActiveInterstitialAds(device),
    ]);
    setSettings(loadedSettings);
    setAds(loadedAds);
  }, [device]);

  useEffect(() => {
    loadCampaignData();

    const handleAdsChange = () => {
      void loadCampaignData();
    };
    window.addEventListener(ADS_UPDATED_EVENT, handleAdsChange);
    window.addEventListener(AD_SETTINGS_UPDATED_EVENT, handleAdsChange);

    const refreshInterval = window.setInterval(() => {
      void loadCampaignData();
    }, 60000);

    return () => {
      window.removeEventListener(ADS_UPDATED_EVENT, handleAdsChange);
      window.removeEventListener(AD_SETTINGS_UPDATED_EVENT, handleAdsChange);
      window.clearInterval(refreshInterval);
    };
  }, [loadCampaignData]);

  // Immediately close any open ad and record restricted transition if entering auth/checkout/dashboard
  useEffect(() => {
    if (currentTargetPage === null) {
      lastRestrictedAtRef.current = Date.now();
      if (activeAdRef.current) {
        setActiveAd(null);
        sessionRef.current = {
          ...sessionRef.current,
          activeElapsedMs: 0,
          lastClosedAt: Date.now(),
        };
        writeSessionState(sessionRef.current);
      }
    }
  }, [currentTargetPage]);

  const selectEligibleAd = useCallback(
    (page: AdTargetPage): Advertisement | null => {
      const now = new Date();
      const dailyCounts = readDailyCounts();
      const activeDevice = deviceRef.current;

      const eligible = adsRef.current
        .filter((ad) => isAdCurrentlyActive(ad, now))
        .filter((ad) => ad.deviceTarget === 'both' || ad.deviceTarget === activeDevice)
        .filter((ad) => isAdEligibleForPage(ad, page))
        .filter((ad) => (dailyCounts[ad.id] || 0) < ad.maxImpressionsPerDay)
        .sort((a, b) => {
          if (b.priority !== a.priority) return b.priority - a.priority;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

      if (eligible.length === 0) return null;

      // Prevent showing the exact same ad back-to-back when alternatives exist
      const lastId = sessionRef.current.lastShownAdId;
      if (eligible.length > 1 && lastId) {
        const nonRepeating = eligible.find((ad) => ad.id !== lastId);
        if (nonRepeating) return nonRepeating;
      }

      return eligible[0];
    },
    []
  );

  // Active browsing timer: pauses on hidden tab, restricted routes, or open modals
  useEffect(() => {
    lastTickAtRef.current = Date.now();

    const handleVisibilityChange = () => {
      lastTickAtRef.current = Date.now();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const interval = window.setInterval(() => {
      const nowMs = Date.now();
      const deltaMs = Math.min(2000, Math.max(0, nowMs - lastTickAtRef.current));
      lastTickAtRef.current = nowMs;

      if (document.visibilityState !== 'visible') return;
      if (activeAdRef.current) return;

      const page = targetPageRef.current;
      if (!page) {
        lastRestrictedAtRef.current = nowMs;
        return;
      }

      const modalOpen = isAnyBlockingModalOpen();
      if (modalOpen) {
        lastBlockingModalAtRef.current = nowMs;
        return;
      }

      const activeSettings = settingsRef.current;
      if (!activeSettings.adsEnabled) return;

      // Accumulate active browsing time on eligible public pages
      const nextElapsed = sessionRef.current.activeElapsedMs + deltaMs;
      sessionRef.current.activeElapsedMs = nextElapsed;
      writeSessionState(sessionRef.current);

      const requiredMs =
        (sessionRef.current.hasShownFirstAd
          ? activeSettings.repeatIntervalSeconds
          : activeSettings.initialDelaySeconds) * 1000;

      if (nextElapsed < requiredMs) return;

      // Never interrupt active form/search typing or immediately after auth/application modals
      if (nowMs - lastInputAtRef.current < 4000) return;
      if (nowMs - lastBlockingModalAtRef.current < 5000) return;
      if (nowMs - lastRestrictedAtRef.current < 5000) return;

      // Also guard against rapid post-close trigger
      if (sessionRef.current.lastClosedAt > 0 && nowMs - sessionRef.current.lastClosedAt < 5000) {
        return;
      }

      const candidate = selectEligibleAd(page);
      if (!candidate) return;

      // Show single interstitial modal & record impression reliably
      sessionRef.current = {
        activeElapsedMs: 0,
        hasShownFirstAd: true,
        lastShownAdId: candidate.id,
        lastClosedAt: sessionRef.current.lastClosedAt,
      };
      writeSessionState(sessionRef.current);
      incrementDailyCount(candidate.id);
      setActiveAd(candidate);

      void adService.recordImpression(
        candidate.id,
        'interstitial',
        deviceRef.current,
        currentPathRef.current
      );
    }, 1000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearInterval(interval);
    };
  }, [selectEligibleAd]);

  const handleClose = useCallback(() => {
    setActiveAd(null);
    sessionRef.current = {
      ...sessionRef.current,
      activeElapsedMs: 0,
      hasShownFirstAd: true,
      lastClosedAt: Date.now(),
    };
    writeSessionState(sessionRef.current);
  }, []);

  const handleCtaClick = useCallback(() => {
    const shown = activeAdRef.current;
    if (shown) {
      void adService.recordClick(
        shown.id,
        'interstitial',
        deviceRef.current,
        currentPathRef.current
      );
    }
    setActiveAd(null);
    sessionRef.current = {
      ...sessionRef.current,
      activeElapsedMs: 0,
      hasShownFirstAd: true,
      lastClosedAt: Date.now(),
    };
    writeSessionState(sessionRef.current);
  }, []);

  return (
    <InterstitialAdModal ad={activeAd} onClose={handleClose} onCtaClick={handleCtaClick} />
  );
};
