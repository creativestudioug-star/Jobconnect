import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ADS_UPDATED_EVENT,
  AD_SETTINGS_UPDATED_EVENT,
  DEFAULT_AD_SETTINGS,
  adService,
} from '../services/adService';
import {
  resolveTargetPageFromPath,
  selectNextSequentialAd,
} from '../services/adValidation';
import { AdDisplaySettings, AdTargetPage, Advertisement } from '../types/database';
import { InterstitialAdModal } from './InterstitialAdModal';

const SESSION_STORAGE_KEY = 'jobconnect_interstitial_session_v2';
const DAILY_CAPS_STORAGE_KEY = 'jobconnect_interstitial_daily_v1';

interface AdSessionState {
  activeElapsedMs: number;
  hasShownFirstAd: boolean;
  lastShownAdId: string | null;
  shownCycleIds: string[];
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

function defaultSessionState(): AdSessionState {
  return {
    activeElapsedMs: 0,
    hasShownFirstAd: false,
    lastShownAdId: null,
    shownCycleIds: [],
    lastClosedAt: 0,
  };
}

function readSessionState(): AdSessionState {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return defaultSessionState();
    const parsed = JSON.parse(raw) as Partial<AdSessionState>;
    return {
      activeElapsedMs: Number(parsed.activeElapsedMs ?? 0) || 0,
      hasShownFirstAd: Boolean(parsed.hasShownFirstAd),
      lastShownAdId: typeof parsed.lastShownAdId === 'string' ? parsed.lastShownAdId : null,
      shownCycleIds: Array.isArray(parsed.shownCycleIds)
        ? parsed.shownCycleIds.filter((x): x is string => typeof x === 'string')
        : [],
      lastClosedAt: Number(parsed.lastClosedAt ?? 0) || 0,
    };
  } catch {
    return defaultSessionState();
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
  const { currentPath, currentUser } = useApp();

  const [device, setDevice] = useState<'desktop' | 'mobile'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop'
  );
  const [settings, setSettings] = useState<AdDisplaySettings>(DEFAULT_AD_SETTINGS);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [activeAd, setActiveAd] = useState<Advertisement | null>(null);

  const sessionRef = useRef<AdSessionState>(
    typeof window !== 'undefined' ? readSessionState() : defaultSessionState()
  );
  const lastInputAtRef = useRef<number>(0);
  const lastBlockingModalAtRef = useRef<number>(0);
  const lastRestrictedAtRef = useRef<number>(0);
  const lastTickAtRef = useRef<number>(Date.now());
  const activeAdRef = useRef<Advertisement | null>(null);

  const cleanRoute = currentPath.split('?')[0].replace(/\/+$/, '') || '/';
  const isAuthLandingView = !currentUser && cleanRoute === '/';
  const currentTargetPage: AdTargetPage | null = isAuthLandingView
    ? null
    : resolveTargetPageFromPath(currentPath);

  const targetPageRef = useRef<AdTargetPage | null>(currentTargetPage);
  const currentPathRef = useRef<string>(currentPath);
  const adsRef = useRef<Advertisement[]>(ads);
  const settingsRef = useRef<AdDisplaySettings>(settings);
  const deviceRef = useRef<'desktop' | 'mobile'>(device);

  activeAdRef.current = activeAd;
  adsRef.current = ads;
  settingsRef.current = settings;
  deviceRef.current = device;
  currentPathRef.current = currentPath;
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

  // Load settings & eligible popup ads from Supabase
  const loadCampaignData = useCallback(async () => {
    const [loadedSettings, loadedAds] = await Promise.all([
      adService.fetchAdSettings(),
      adService.fetchActiveInterstitialAds(device),
    ]);
    setSettings(loadedSettings);
    setAds(loadedAds);
  }, [device]);

  useEffect(() => {
    void loadCampaignData();

    const handleAdsChange = () => {
      void loadCampaignData();
    };
    window.addEventListener(ADS_UPDATED_EVENT, handleAdsChange);
    window.addEventListener(AD_SETTINGS_UPDATED_EVENT, handleAdsChange);
    window.addEventListener('focus', handleAdsChange);

    const refreshInterval = window.setInterval(() => {
      void loadCampaignData();
    }, 30000);

    return () => {
      window.removeEventListener(ADS_UPDATED_EVENT, handleAdsChange);
      window.removeEventListener(AD_SETTINGS_UPDATED_EVENT, handleAdsChange);
      window.removeEventListener('focus', handleAdsChange);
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

  const pickNextAd = useCallback(
    (page: AdTargetPage): { ad: Advertisement | null; nextShownCycleIds: string[] } => {
      return selectNextSequentialAd({
        ads: adsRef.current,
        page,
        device: deviceRef.current,
        placementKind: 'popup',
        shownCycleIds: sessionRef.current.shownCycleIds,
        lastShownAdId: sessionRef.current.lastShownAdId,
        dailyCounts: readDailyCounts(),
        now: new Date(),
      });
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

      if (isAnyBlockingModalOpen()) {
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

      // Guard against rapid post-close trigger
      if (sessionRef.current.lastClosedAt > 0 && nowMs - sessionRef.current.lastClosedAt < 5000) {
        return;
      }

      const { ad: candidate, nextShownCycleIds } = pickNextAd(page);
      if (!candidate) return;

      // Show single interstitial modal & advance sequential round-robin cycle
      sessionRef.current = {
        activeElapsedMs: 0,
        hasShownFirstAd: true,
        lastShownAdId: candidate.id,
        shownCycleIds: nextShownCycleIds,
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
  }, [pickNextAd]);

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

