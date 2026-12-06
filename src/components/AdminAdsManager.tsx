import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BarChart3,
  CheckCircle2,
  Clock,
  Database,
  Edit3,
  Eye,
  Film,
  ImagePlus,
  Megaphone,
  Monitor,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  Plus,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdAnalyticsEvent,
  AdDeviceTarget,
  AdDisplaySettings,
  AdMediaType,
  AdPlacement,
  AdStatus,
  AdTargetPage,
  Advertisement,
  ChannelBannersSettings,
} from '../types/database';
import {
  DEFAULT_AD_SETTINGS,
  DEFAULT_CHANNEL_BANNERS_SETTINGS,
  adService,
} from '../services/adService';
import {
  AD_DEVICE_LABELS,
  AD_PRIORITY_OPTIONS,
  AD_TARGET_PAGE_LABELS,
  AD_TYPE_OPTIONS,
  computeCtrPercent,
  detectAdMediaTypeFromUrl,
  getAdTypeLabel,
  getPriorityLabel,
  isAdCurrentlyActive,
  isAdExpired,
  isPopupPlacement,
  validateAdDisplaySettings,
  validateAdImageFile,
  validateAdMediaFile,
  validateAdSchedule,
  validateChannelBannersSettings,
  validateDestinationUrl,
} from '../services/adValidation';
import { useApp } from '../context/AppContext';
import { InterstitialAdCard } from './InterstitialAdModal';
import { BannerAdCard } from './BannerAdSlot';
import { ChannelPromotionalBanners } from './ChannelPromotionalBanners';
import { CAREER_BANNER_IMAGE_URL } from '../data/constants';
import { BRAND } from '../config/brand';

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function defaultStartDatetime(): string {
  return toDatetimeLocalValue(new Date().toISOString());
}

function defaultExpiryDatetime(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return toDatetimeLocalValue(d.toISOString());
}

const SPECIFIC_PAGE_KEYS: AdTargetPage[] = [
  'home',
  'jobs',
  'job_details',
  'companies',
  'career_advice',
  'about',
  'contact',
];

export const AdminAdsManager: React.FC = () => {
  const { pushToast } = useApp();

  const [ads, setAds] = useState<Advertisement[]>([]);
  const [analyticsEvents, setAnalyticsEvents] = useState<AdAnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Global Interstitial Display Settings
  const [adSettings, setAdSettings] = useState<AdDisplaySettings>(DEFAULT_AD_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  // WhatsApp & Telegram Channel Banner Settings
  const [channelSettings, setChannelSettings] = useState<ChannelBannersSettings>(
    DEFAULT_CHANNEL_BANNERS_SETTINGS
  );
  const [savingChannelSettings, setSavingChannelSettings] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'paused' | 'expired' | 'archived' | 'draft'
  >('all');
  const [mediaFilter, setMediaFilter] = useState<'all' | AdMediaType>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'popup' | 'banner'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form / Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [advertiserName, setAdvertiserName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Learn More');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageStoragePath, setImageStoragePath] = useState<string | undefined>(undefined);
  const [posterUrl, setPosterUrl] = useState('');
  const [posterStoragePath, setPosterStoragePath] = useState<string | undefined>(undefined);
  const [mediaType, setMediaType] = useState<AdMediaType>('image');
  const [durationSeconds, setDurationSeconds] = useState<number>(15);
  const [placement, setPlacement] = useState<AdPlacement>('interstitial');
  const [deviceTarget, setDeviceTarget] = useState<AdDeviceTarget>('both');
  const [priority, setPriority] = useState<number>(5);
  const [maxImpressionsPerDay, setMaxImpressionsPerDay] = useState<number>(3);
  const [targetPages, setTargetPages] = useState<AdTargetPage[]>(['all']);
  const [status, setStatus] = useState<AdStatus>('active');
  const [startsAt, setStartsAt] = useState(defaultStartDatetime);
  const [expiresAt, setExpiresAt] = useState(defaultExpiryDatetime);

  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadAds = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [list, loadedSettings, loadedChannels, events] = await Promise.all([
        adService.fetchAllAds(),
        adService.fetchAdSettings(),
        adService.fetchChannelBannerSettings(),
        adService.fetchAnalyticsEvents(500),
      ]);
      setAds(list);
      setAdSettings(loadedSettings);
      setChannelSettings(loadedChannels);
      setAnalyticsEvents(events);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load advertisements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const resetForm = () => {
    setEditingId(null);
    setAdvertiserName('');
    setTitle('');
    setDescription('');
    setCtaLabel('Learn More');
    setDestinationUrl('');
    setImageUrl('');
    setImageStoragePath(undefined);
    setPosterUrl('');
    setPosterStoragePath(undefined);
    setMediaType('image');
    setDurationSeconds(15);
    setPlacement('interstitial');
    setDeviceTarget('both');
    setPriority(5);
    setMaxImpressionsPerDay(3);
    setTargetPages(['all']);
    setStatus('active');
    setStartsAt(defaultStartDatetime());
    setExpiresAt(defaultExpiryDatetime());
    setFormError('');
  };

  const openCreateForm = () => {
    resetForm();
    setEditorOpen(true);
  };

  const openEditForm = (ad: Advertisement) => {
    const resolvedMediaType: AdMediaType =
      ad.mediaType === 'video' || detectAdMediaTypeFromUrl(ad.imageUrl) === 'video'
        ? 'video'
        : 'image';
    setEditingId(ad.id);
    setAdvertiserName(ad.advertiserName);
    setTitle(ad.title);
    setDescription(ad.description);
    setCtaLabel(ad.ctaLabel || 'Learn More');
    setDestinationUrl(ad.destinationUrl);
    setImageUrl(ad.imageUrl);
    setImageStoragePath(ad.imageStoragePath);
    setPosterUrl(ad.posterUrl || '');
    setPosterStoragePath(ad.posterStoragePath);
    setMediaType(resolvedMediaType);
    setDurationSeconds(ad.durationSeconds ?? 15);
    setPlacement(isPopupPlacement(ad.placement) ? 'interstitial' : 'homepage_banner');
    setDeviceTarget(ad.deviceTarget);
    setPriority(ad.priority ?? 5);
    setMaxImpressionsPerDay(ad.maxImpressionsPerDay ?? 3);
    setTargetPages(ad.targetPages && ad.targetPages.length > 0 ? ad.targetPages : ['all']);
    setStatus(ad.status);
    setStartsAt(toDatetimeLocalValue(ad.startsAt));
    setExpiresAt(toDatetimeLocalValue(ad.expiresAt));
    setFormError('');
    setEditorOpen(true);
  };

  const handleSaveTimerSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAdDisplaySettings(
      adSettings.initialDelaySeconds,
      adSettings.repeatIntervalSeconds
    );
    if (!check.valid) {
      pushToast('Invalid timing settings', check.error || 'Check interval values.', 'error');
      return;
    }

    try {
      setSavingSettings(true);
      const updated = await adService.updateAdSettings({
        initialDelaySeconds: adSettings.initialDelaySeconds,
        repeatIntervalSeconds: adSettings.repeatIntervalSeconds,
        adsEnabled: adSettings.adsEnabled,
      });
      setAdSettings(updated);
      pushToast(
        'Display intervals saved',
        `First pop-up after ${updated.initialDelaySeconds}s, repeat every ${updated.repeatIntervalSeconds}s.`
      );
    } catch (err) {
      pushToast(
        'Failed to save intervals',
        err instanceof Error ? err.message : 'Ensure migration 005_interstitial_ads.sql has been executed.',
        'error'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveChannelBanners = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateChannelBannersSettings(channelSettings);
    if (!check.valid || !check.sanitized) {
      pushToast(
        'Invalid channel banner configuration',
        check.error || 'Verify headings, URLs, and placement interval.',
        'error'
      );
      return;
    }

    try {
      setSavingChannelSettings(true);
      const updated = await adService.updateChannelBannerSettings(check.sanitized);
      setChannelSettings(updated);
      pushToast(
        'Channel banners saved',
        `Feed banners configured every ${updated.intervalJobs} job listings.`
      );
    } catch (err) {
      pushToast(
        'Failed to save channel banners',
        err instanceof Error
          ? err.message
          : 'Ensure migration 011_channel_banners.sql has been executed.',
        'error'
      );
    } finally {
      setSavingChannelSettings(false);
    }
  };

  const handleMediaFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateAdMediaFile(file);
    if (!validation.valid || !validation.mediaType) {
      setFormError(validation.error || 'Invalid creative file.');
      return;
    }

    try {
      setFormError('');
      setUploadingMedia(true);
      const uploaded = await adService.uploadAdMedia(file);
      setImageUrl(uploaded.imageUrl);
      setImageStoragePath(uploaded.imageStoragePath);
      setMediaType(uploaded.mediaType);
      pushToast(
        'Media uploaded',
        `${uploaded.mediaType === 'video' ? 'Video (MP4/WebM)' : 'Image'} detected and stored in Supabase Storage.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to upload creative.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handlePosterFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateAdImageFile(file);
    if (!validation.valid) {
      setFormError(validation.error || 'Invalid video poster image.');
      return;
    }

    try {
      setFormError('');
      setUploadingPoster(true);
      const uploaded = await adService.uploadAdPoster(file);
      setPosterUrl(uploaded.posterUrl);
      setPosterStoragePath(uploaded.posterStoragePath);
      pushToast('Video thumbnail uploaded', 'Poster frame attached to this video advertisement.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to upload video thumbnail.');
    } finally {
      setUploadingPoster(false);
    }
  };

  const toggleTargetPage = (page: AdTargetPage) => {
    if (page === 'all') {
      setTargetPages(['all']);
      return;
    }

    setTargetPages((prev) => {
      const withoutAll = prev.filter((p) => p !== 'all');
      const exists = withoutAll.includes(page);
      const updated = exists ? withoutAll.filter((p) => p !== page) : [...withoutAll, page];
      return updated.length === 0 ? ['all'] : updated;
    });
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (advertiserName.trim().length < 2) {
      setFormError('Advertiser name must be at least 2 characters.');
      return;
    }
    if (title.trim().length < 3) {
      setFormError('Advertisement title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Advertisement description must be at least 10 characters.');
      return;
    }
    if (ctaLabel.trim().length < 2 || ctaLabel.trim().length > 40) {
      setFormError('Call-to-action label must be between 2 and 40 characters.');
      return;
    }
    const urlCheck = validateDestinationUrl(destinationUrl);
    if (!urlCheck.valid) {
      setFormError(urlCheck.error || 'Enter a valid destination URL.');
      return;
    }
    const scheduleCheck = validateAdSchedule(startsAt, expiresAt);
    if (!scheduleCheck.valid) {
      setFormError(scheduleCheck.error || 'Invalid schedule window.');
      return;
    }
    if (!Number.isFinite(maxImpressionsPerDay) || maxImpressionsPerDay < 1 || maxImpressionsPerDay > 100) {
      setFormError('Max impressions per user per day must be between 1 and 100.');
      return;
    }
    if (!Number.isFinite(durationSeconds) || durationSeconds < 5 || durationSeconds > 300) {
      setFormError('Advertisement duration must be between 5 and 300 seconds.');
      return;
    }
    if (!imageUrl) {
      setFormError(
        mediaType === 'video'
          ? 'Please upload an advertisement video (MP4 or WebM, max 25 MB).'
          : 'Please upload an advertisement image (PNG, JPG, JPEG, WebP, max 5 MB).'
      );
      return;
    }
    const detectedUrlType = detectAdMediaTypeFromUrl(imageUrl);
    if (detectedUrlType !== mediaType) {
      setFormError(
        detectedUrlType === 'video'
          ? 'The uploaded creative is a video file. Select "Video Ad" or upload an image file.'
          : 'The uploaded creative is an image file. Select "Image Ad" or upload an MP4/WebM video.'
      );
      return;
    }

    try {
      setFormError('');
      setSaving(true);
      const payload = {
        advertiserName: advertiserName.trim(),
        title: title.trim(),
        description: description.trim(),
        ctaLabel: ctaLabel.trim(),
        destinationUrl: urlCheck.normalizedUrl!,
        imageUrl,
        imageStoragePath,
        posterUrl: mediaType === 'video' && posterUrl ? posterUrl : undefined,
        posterStoragePath: mediaType === 'video' && posterStoragePath ? posterStoragePath : undefined,
        mediaType,
        durationSeconds: Math.round(durationSeconds),
        priority,
        maxImpressionsPerDay: Math.round(maxImpressionsPerDay),
        targetPages: targetPages.length > 0 ? targetPages : (['all'] as AdTargetPage[]),
        placement,
        deviceTarget,
        status,
        startsAt: new Date(startsAt).toISOString(),
        expiresAt: new Date(expiresAt).toISOString(),
      };

      if (editingId) {
        await adService.updateAd(editingId, payload);
        pushToast('Advertisement updated', 'Campaign changes are now live.');
      } else {
        await adService.createAd(payload);
        pushToast(
          'Advertisement created',
          isPopupPlacement(placement)
            ? 'Campaign added to timed pop-up sequential rotation.'
            : 'Banner campaign published to public placements.'
        );
      }

      await loadAds();
      setEditorOpen(false);
      resetForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save advertisement.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (ad: Advertisement, nextStatus: AdStatus) => {
    try {
      await adService.updateAdStatus(ad.id, nextStatus);
      await loadAds();
      pushToast('Campaign status updated', `"${ad.title}" marked as ${nextStatus}.`);
    } catch (err) {
      pushToast(
        'Update failed',
        err instanceof Error ? err.message : 'Unable to update ad status.',
        'error'
      );
    }
  };

  const handleDeleteAd = async (ad: Advertisement) => {
    try {
      await adService.deleteAd(ad);
      setConfirmDeleteId(null);
      await loadAds();
      pushToast('Advertisement deleted', `"${ad.title}" has been removed.`, 'info');
    } catch (err) {
      pushToast(
        'Delete failed',
        err instanceof Error ? err.message : 'Unable to delete advertisement.',
        'error'
      );
    }
  };

  const analytics = useMemo(() => {
    const totalImpressions = ads.reduce((sum, ad) => sum + ad.impressionsCount, 0);
    const totalClicks = ads.reduce((sum, ad) => sum + ad.clicksCount, 0);
    const activeCount = ads.filter((ad) => isAdCurrentlyActive(ad)).length;
    const expiredCount = ads.filter((ad) => isAdExpired(ad)).length;

    const desktopImp = analyticsEvents.filter(
      (e) => e.eventType === 'impression' && e.deviceType === 'desktop'
    ).length;
    const desktopClk = analyticsEvents.filter(
      (e) => e.eventType === 'click' && e.deviceType === 'desktop'
    ).length;
    const mobileImp = analyticsEvents.filter(
      (e) => e.eventType === 'impression' && e.deviceType === 'mobile'
    ).length;
    const mobileClk = analyticsEvents.filter(
      (e) => e.eventType === 'click' && e.deviceType === 'mobile'
    ).length;

    const imageAds = ads.filter((a) => a.mediaType !== 'video');
    const videoAds = ads.filter((a) => a.mediaType === 'video');

    const topPerformers = [...ads]
      .sort((a, b) => b.impressionsCount - a.impressionsCount)
      .slice(0, 3);

    return {
      totalImpressions,
      totalClicks,
      overallCtr: computeCtrPercent(totalImpressions, totalClicks),
      activeCount,
      expiredCount,
      desktop: { imp: desktopImp, clk: desktopClk, ctr: computeCtrPercent(desktopImp, desktopClk) },
      mobile: { imp: mobileImp, clk: mobileClk, ctr: computeCtrPercent(mobileImp, mobileClk) },
      imageStats: {
        count: imageAds.length,
        imp: imageAds.reduce((s, a) => s + a.impressionsCount, 0),
        clk: imageAds.reduce((s, a) => s + a.clicksCount, 0),
      },
      videoStats: {
        count: videoAds.length,
        imp: videoAds.reduce((s, a) => s + a.impressionsCount, 0),
        clk: videoAds.reduce((s, a) => s + a.clicksCount, 0),
      },
      topPerformers,
    };
  }, [ads, analyticsEvents]);

  const filteredAds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ads.filter((ad) => {
      const expired = isAdExpired(ad);
      if (statusFilter === 'expired' && !expired) return false;
      if (statusFilter === 'active' && !isAdCurrentlyActive(ad)) return false;
      if (
        (statusFilter === 'paused' || statusFilter === 'archived' || statusFilter === 'draft') &&
        ad.status !== statusFilter
      ) {
        return false;
      }
      if (mediaFilter !== 'all' && ad.mediaType !== mediaFilter) return false;
      if (typeFilter === 'popup' && !isPopupPlacement(ad.placement)) return false;
      if (typeFilter === 'banner' && isPopupPlacement(ad.placement)) return false;
      if (q && !`${ad.advertiserName} ${ad.title} ${ad.description}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [ads, statusFilter, mediaFilter, typeFilter, searchQuery]);

  const previewAdModel: Advertisement = {
    id: editingId || 'preview',
    advertiserName: advertiserName || 'Advertiser Name',
    title: title || 'Your Advertisement Headline Appears Here',
    description:
      description ||
      'Preview your advertisement creative, Sponsored disclosure, and full-card destination link before publishing live.',
    ctaLabel: ctaLabel || 'Learn More',
    destinationUrl: destinationUrl || BRAND.defaultPreviewUrl,
    imageUrl: imageUrl || (mediaType === 'video' ? '' : CAREER_BANNER_IMAGE_URL),
    posterUrl: mediaType === 'video' && posterUrl ? posterUrl : undefined,
    mediaType,
    durationSeconds,
    priority,
    maxImpressionsPerDay,
    targetPages,
    placement,
    deviceTarget,
    status,
    startsAt: startsAt || new Date().toISOString(),
    expiresAt: expiresAt || new Date(Date.now() + 86400000).toISOString(),
    impressionsCount: 0,
    clicksCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return (
    <div className="space-y-6">
      {/* Header & Supabase Connection Status */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#08A66A]" />
            <h2 className="type-card-title text-lg text-[#102A43]">
              Timed Pop-Up Advertisement Management
            </h2>
          </div>
          <p className="text-xs text-slate-600 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-slate-400" />
            {adService.isSupabaseLive()
              ? 'Connected to Supabase PostgreSQL & Storage (interstitial pop-ups · RLS enforced)'
              : 'Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to manage live campaigns'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create Advertisement
        </button>
      </div>

      {/* Global Timed Interstitial Interval Configuration */}
      <form
        onSubmit={handleSaveTimerSettings}
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#102A43] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#08A66A]" />
              Global Timed Pop-Up Intervals & Delivery Rules
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Timers pause when the browser tab is inactive and never fire during login,
              registration, checkout, or job application submission.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#102A43] shrink-0">
            <input
              type="checkbox"
              checked={adSettings.adsEnabled}
              onChange={(e) =>
                setAdSettings((prev) => ({ ...prev, adsEnabled: e.target.checked }))
              }
              className="w-4 h-4 accent-[#08A66A] rounded"
            />
            Enable Pop-Up Ads Globally
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label
              htmlFor="ad-initial-delay"
              className="block type-label text-slate-600 mb-1"
            >
              First Ad Delay (seconds)
            </label>
            <input
              id="ad-initial-delay"
              type="number"
              min={5}
              max={3600}
              value={adSettings.initialDelaySeconds}
              onChange={(e) =>
                setAdSettings((prev) => ({
                  ...prev,
                  initialDelaySeconds: Number(e.target.value) || 60,
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm tabular-nums focus:border-[#08A66A] focus:outline-none"
            />
            <p className="text-[11px] text-slate-500 mt-1">Default: 60s of active browsing</p>
          </div>

          <div>
            <label
              htmlFor="ad-repeat-interval"
              className="block type-label text-slate-600 mb-1"
            >
              Subsequent Ad Interval (seconds)
            </label>
            <input
              id="ad-repeat-interval"
              type="number"
              min={15}
              max={7200}
              value={adSettings.repeatIntervalSeconds}
              onChange={(e) =>
                setAdSettings((prev) => ({
                  ...prev,
                  repeatIntervalSeconds: Number(e.target.value) || 180,
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm tabular-nums focus:border-[#08A66A] focus:outline-none"
            />
            <p className="text-[11px] text-slate-500 mt-1">Default: 180s (3 minutes)</p>
          </div>

          <div className="sm:pb-5">
            <button
              type="submit"
              disabled={savingSettings}
              className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {savingSettings ? 'Saving...' : 'Save Timing Settings'}
            </button>
          </div>
        </div>
      </form>

      {/* WhatsApp & Telegram Channel Banners Configuration */}
      <form
        onSubmit={handleSaveChannelBanners}
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#102A43]">
              WhatsApp &amp; Telegram Job Feed Banners
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Stacked promotional channel banners inserted between job listings at a configurable
              interval.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#102A43]">
              <input
                type="checkbox"
                checked={channelSettings.whatsapp.enabled}
                onChange={(e) =>
                  setChannelSettings((prev) => ({
                    ...prev,
                    whatsapp: { ...prev.whatsapp, enabled: e.target.checked },
                  }))
                }
                className="w-4 h-4 accent-[#08A66A] rounded"
              />
              Enable WhatsApp Banner
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#102A43]">
              <input
                type="checkbox"
                checked={channelSettings.telegram.enabled}
                onChange={(e) =>
                  setChannelSettings((prev) => ({
                    ...prev,
                    telegram: { ...prev.telegram, enabled: e.target.checked },
                  }))
                }
                className="w-4 h-4 accent-[#08A66A] rounded"
              />
              Enable Telegram Banner
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* WhatsApp Controls */}
          <div className="lg:col-span-5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4 space-y-3">
            <p className="text-xs font-semibold text-[#102A43]">WhatsApp Channel Banner</p>
            <div>
              <label
                htmlFor="wa-banner-heading"
                className="block type-label text-slate-600 mb-1"
              >
                Heading
              </label>
              <input
                id="wa-banner-heading"
                type="text"
                value={channelSettings.whatsapp.heading}
                onChange={(e) =>
                  setChannelSettings((prev) => ({
                    ...prev,
                    whatsapp: { ...prev.whatsapp, heading: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#08A66A] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="wa-banner-subheading"
                className="block type-label text-slate-600 mb-1"
              >
                Description / Subheading
              </label>
              <input
                id="wa-banner-subheading"
                type="text"
                value={channelSettings.whatsapp.subheading}
                onChange={(e) =>
                  setChannelSettings((prev) => ({
                    ...prev,
                    whatsapp: { ...prev.whatsapp, subheading: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#08A66A] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="wa-banner-url" className="block type-label text-slate-600 mb-1">
                Official WhatsApp Channel URL
              </label>
              <input
                id="wa-banner-url"
                type="url"
                value={channelSettings.whatsapp.url}
                onChange={(e) =>
                  setChannelSettings((prev) => ({
                    ...prev,
                    whatsapp: { ...prev.whatsapp, url: e.target.value },
                  }))
                }
                placeholder="https://whatsapp.com/channel/..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#08A66A] focus:outline-none"
              />
            </div>
          </div>

          {/* Telegram Controls */}
          <div className="lg:col-span-5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4 space-y-3">
            <p className="text-xs font-semibold text-[#102A43]">Telegram Channel Banner</p>
            <div>
              <label
                htmlFor="tg-banner-heading"
                className="block type-label text-slate-600 mb-1"
              >
                Heading
              </label>
              <input
                id="tg-banner-heading"
                type="text"
                value={channelSettings.telegram.heading}
                onChange={(e) =>
                  setChannelSettings((prev) => ({
                    ...prev,
                    telegram: { ...prev.telegram, heading: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#08A66A] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="tg-banner-subheading"
                className="block type-label text-slate-600 mb-1"
              >
                Description / Subheading
              </label>
              <input
                id="tg-banner-subheading"
                type="text"
                value={channelSettings.telegram.subheading}
                onChange={(e) =>
                  setChannelSettings((prev) => ({
                    ...prev,
                    telegram: { ...prev.telegram, subheading: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#08A66A] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="tg-banner-url" className="block type-label text-slate-600 mb-1">
                Official Telegram Channel URL
              </label>
              <input
                id="tg-banner-url"
                type="url"
                value={channelSettings.telegram.url}
                onChange={(e) =>
                  setChannelSettings((prev) => ({
                    ...prev,
                    telegram: { ...prev.telegram, url: e.target.value },
                  }))
                }
                placeholder="https://t.me/..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#08A66A] focus:outline-none"
              />
            </div>
          </div>

          {/* Placement Frequency */}
          <div className="lg:col-span-2 rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <label
                htmlFor="channel-interval-jobs"
                className="block type-label text-slate-600"
              >
                Placement Interval (Jobs)
              </label>
              <input
                id="channel-interval-jobs"
                type="number"
                min={3}
                max={50}
                value={channelSettings.intervalJobs}
                onChange={(e) =>
                  setChannelSettings((prev) => ({
                    ...prev,
                    intervalJobs: Number(e.target.value) || 5,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums focus:border-[#08A66A] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[5, 8, 10].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setChannelSettings((prev) => ({ ...prev, intervalJobs: preset }))
                    }
                    className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
                      channelSettings.intervalJobs === preset
                        ? 'bg-[#00182D] text-[#00E879]'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    Every {preset}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Shown between job cards every {Math.max(3, channelSettings.intervalJobs || 5)}{' '}
                listings (min 3).
              </p>
            </div>

            <button
              type="submit"
              disabled={savingChannelSettings}
              className="w-full px-4 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {savingChannelSettings ? 'Saving...' : 'Save Channels'}
            </button>
          </div>
        </div>

        {/* Live Stacked Feed Preview */}
        {(channelSettings.whatsapp.enabled || channelSettings.telegram.enabled) && (
          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <p className="text-xs font-medium text-slate-500">
              Live Feed Preview (rendered vertically after every{' '}
              {Math.max(3, channelSettings.intervalJobs || 5)} job cards)
            </p>
            <ChannelPromotionalBanners settings={channelSettings} previewMode />
          </div>
        )}
      </form>

      {/* Advertising Performance KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-slate-400" />
            Total Impressions
          </p>
          <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
            {analytics.totalImpressions.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <MousePointerClick className="w-3.5 h-3.5 text-slate-400" />
            Total Clicks
          </p>
          <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
            {analytics.totalClicks.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-[#08A66A]" />
            Click-Through Rate
          </p>
          <p className="text-2xl font-semibold text-[#08A66A] tabular-nums mt-1">
            {analytics.overallCtr}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Active / Expired</p>
          <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
            {analytics.activeCount}{' '}
            <span className="text-sm font-medium text-slate-400">
              / {analytics.expiredCount} exp
            </span>
          </p>
        </div>
      </div>

      {/* Format & Device Performance Breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-[#102A43] mb-4">
          Advertisement Performance Breakdown
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg bg-[#F4F7FA] border border-slate-200 p-3.5">
            <p className="text-xs font-semibold text-[#102A43] flex items-center gap-1.5">
              <ImagePlus className="w-3.5 h-3.5 text-[#08A66A]" />
              Image Pop-Ups
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {analytics.imageStats.count} campaigns
            </p>
            <div className="mt-2.5 flex items-baseline justify-between text-xs tabular-nums">
              <span className="text-slate-600">{analytics.imageStats.imp} imp</span>
              <span className="font-semibold text-[#08A66A]">
                {computeCtrPercent(analytics.imageStats.imp, analytics.imageStats.clk)} CTR
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-[#F4F7FA] border border-slate-200 p-3.5">
            <p className="text-xs font-semibold text-[#102A43] flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-[#08A66A]" />
              Video Pop-Ups
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {analytics.videoStats.count} campaigns
            </p>
            <div className="mt-2.5 flex items-baseline justify-between text-xs tabular-nums">
              <span className="text-slate-600">{analytics.videoStats.imp} imp</span>
              <span className="font-semibold text-[#08A66A]">
                {computeCtrPercent(analytics.videoStats.imp, analytics.videoStats.clk)} CTR
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-[#F4F7FA] border border-slate-200 p-3.5">
            <p className="text-xs font-semibold text-[#102A43] flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-slate-500" />
              Desktop Events
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              Recent {analyticsEvents.length} logged events
            </p>
            <div className="mt-2.5 flex items-baseline justify-between text-xs tabular-nums">
              <span className="text-slate-600">{analytics.desktop.imp} imp</span>
              <span className="font-semibold text-[#08A66A]">{analytics.desktop.ctr} CTR</span>
            </div>
          </div>

          <div className="rounded-lg bg-[#F4F7FA] border border-slate-200 p-3.5">
            <p className="text-xs font-semibold text-[#102A43] flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-slate-500" />
              Mobile Events
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              Responsive modal views
            </p>
            <div className="mt-2.5 flex items-baseline justify-between text-xs tabular-nums">
              <span className="text-slate-600">{analytics.mobile.imp} imp</span>
              <span className="font-semibold text-[#08A66A]">{analytics.mobile.ctr} CTR</span>
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Advertisement Drawer + Live Interstitial Preview */}
      {editorOpen && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="type-card-title text-lg text-[#102A43]">
                {editingId ? 'Edit Pop-Up Advertisement' : 'Create Timed Pop-Up Advertisement'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload an image or video creative, set page targeting, priority, and daily user
                frequency limits, then preview the modal before publishing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditorOpen(false);
                resetForm();
              }}
              className="text-xs font-semibold text-slate-500 hover:text-[#102A43]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Left: Form */}
            <form onSubmit={handleSaveAd} className="xl:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Advertisement Type
                  </label>
                  <select
                    value={isPopupPlacement(placement) ? 'interstitial' : 'homepage_banner'}
                    onChange={(e) => setPlacement(e.target.value as AdPlacement)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#08A66A] focus:outline-none"
                  >
                    {AD_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Advertiser Name
                  </label>
                  <input
                    type="text"
                    value={advertiserName}
                    onChange={(e) => setAdvertiserName(e.target.value)}
                    placeholder="e.g. Stanbic Bank Uganda"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Campaign Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AdStatus)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#08A66A] focus:outline-none"
                  >
                    <option value="active">Active (Live when within schedule)</option>
                    <option value="paused">Paused (Inactive)</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block type-label text-slate-600 mb-1">
                  Advertisement Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 2027 Graduate Leadership Programme — Apply Today"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block type-label text-slate-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Concise message shown inside the pop-up card..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Destination URL (https:// or http://)
                  </label>
                  <input
                    type="url"
                    value={destinationUrl}
                    onChange={(e) => setDestinationUrl(e.target.value)}
                    placeholder="https://example.co.ug/careers"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Call-to-Action Button Label
                  </label>
                  <input
                    type="text"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    maxLength={40}
                    placeholder="Learn More"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#08A66A] focus:outline-none"
                  >
                    {AD_PRIORITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Duration (seconds)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={durationSeconds}
                    onChange={(e) => setDurationSeconds(Number(e.target.value) || 15)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#08A66A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Max Views / User / Day
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={maxImpressionsPerDay}
                    onChange={(e) => setMaxImpressionsPerDay(Number(e.target.value) || 1)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#08A66A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Device Target
                  </label>
                  <select
                    value={deviceTarget}
                    onChange={(e) => setDeviceTarget(e.target.value as AdDeviceTarget)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#08A66A] focus:outline-none"
                  >
                    <option value="both">Desktop & Mobile</option>
                    <option value="desktop">Desktop Only</option>
                    <option value="mobile">Mobile Only</option>
                  </select>
                </div>
              </div>

              {/* Target Website Pages */}
              <div>
                <label className="block type-label text-slate-600 mb-1.5">
                  Display on Website Pages
                </label>
                <div className="rounded-xl border border-slate-200 bg-[#F4F7FA] p-3.5 space-y-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={targetPages.includes('all')}
                      onChange={() => toggleTargetPage('all')}
                      className="w-4 h-4 accent-[#08A66A] rounded"
                    />
                    {AD_TARGET_PAGE_LABELS.all}
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200/80">
                    {SPECIFIC_PAGE_KEYS.map((pageKey) => {
                      const checked = targetPages.includes(pageKey);
                      return (
                        <label
                          key={pageKey}
                          className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTargetPage(pageKey)}
                            className="w-4 h-4 accent-[#08A66A] rounded"
                          />
                          <span className="truncate">{AD_TARGET_PAGE_LABELS[pageKey]}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#08A66A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Expiry Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#08A66A] focus:outline-none"
                  />
                </div>
              </div>

              {/* Media Type Selector + Creative Upload (Images or Videos) */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="block type-label text-slate-600">
                    Advertisement Media Type
                  </label>
                  <div
                    role="group"
                    aria-label="Advertisement media type"
                    className="inline-flex rounded-lg bg-[#F4F7FA] border border-slate-200 p-0.5 self-start"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMediaType('image');
                        setFormError('');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        mediaType === 'image'
                          ? 'bg-[#00182D] text-white'
                          : 'text-slate-600 hover:text-[#00182D]'
                      }`}
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      Image Ad
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMediaType('video');
                        setFormError('');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        mediaType === 'video'
                          ? 'bg-[#00182D] text-white'
                          : 'text-slate-600 hover:text-[#00182D]'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5" />
                      Video Ad
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border-2 border-dashed border-slate-300 bg-[#F4F7FA]">
                  <div className="flex items-center gap-3 min-w-0">
                    {imageUrl ? (
                      detectAdMediaTypeFromUrl(imageUrl) === 'video' ? (
                        <video
                          src={imageUrl}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-16 h-11 rounded-lg object-contain border border-slate-200 bg-[#00182D] shrink-0"
                        />
                      ) : (
                        <img
                          src={imageUrl}
                          alt="Uploaded creative thumbnail"
                          className="w-16 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      )
                    ) : (
                      <div className="w-12 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                        {mediaType === 'video' ? (
                          <Film className="w-5 h-5" />
                        ) : (
                          <ImagePlus className="w-5 h-5" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#102A43] truncate">
                        {imageUrl
                          ? `${detectAdMediaTypeFromUrl(imageUrl) === 'video' ? 'Video' : 'Image'} creative attached`
                          : mediaType === 'video'
                            ? 'Upload Video Ad (MP4 or WebM · max 25 MB)'
                            : 'Upload Image Ad (JPG, JPEG, PNG, or WebP · max 5 MB)'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {adService.isSupabaseLive()
                          ? 'Auto-detects Image vs Video and stores in Supabase Storage'
                          : 'Supabase Storage required to upload creatives'}
                      </p>
                    </div>
                  </div>
                  <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-xs font-semibold shrink-0">
                    {mediaType === 'video' ? (
                      <Film className="w-3.5 h-3.5" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    {uploadingMedia
                      ? 'Uploading...'
                      : imageUrl
                        ? 'Replace Media'
                        : mediaType === 'video'
                          ? 'Upload Video'
                          : 'Upload Image'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.mp4,.webm,image/png,image/jpeg,image/webp,video/mp4,video/webm"
                      onChange={handleMediaFileSelect}
                      disabled={uploadingMedia || uploadingPoster}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Optional Video Poster / Thumbnail Upload when Video Ad is selected */}
                {mediaType === 'video' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center gap-3 min-w-0">
                      {posterUrl ? (
                        <img
                          src={posterUrl}
                          alt="Video poster thumbnail"
                          className="w-14 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-9 rounded-lg bg-[#F4F7FA] border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                          <ImagePlus className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#102A43] truncate">
                          {posterUrl
                            ? 'Video Thumbnail / Poster Attached'
                            : 'Optional Video Thumbnail / Poster Image'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Shown while video buffers (PNG, JPG, WebP · max 5 MB)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {posterUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setPosterUrl('');
                            setPosterStoragePath(undefined);
                          }}
                          title="Remove poster thumbnail"
                          className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-[#F4F7FA] hover:bg-slate-200 text-[#102A43] text-xs font-semibold">
                        <ImagePlus className="w-3.5 h-3.5" />
                        {uploadingPoster
                          ? 'Uploading...'
                          : posterUrl
                            ? 'Replace Poster'
                            : 'Upload Poster'}
                        <input
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                          onChange={handlePosterFileSelect}
                          disabled={uploadingPoster || uploadingMedia}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {formError && (
                <p className="text-xs font-semibold text-red-600" role="alert">
                  {formError}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={saving || uploadingMedia || uploadingPoster}
                  className="px-6 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Advertisement'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditorOpen(false);
                    resetForm();
                  }}
                  className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
              </div>
            </form>

            {/* Right: Live Preview */}
            <div className="xl:col-span-5 bg-[#F4F7FA] rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#102A43] uppercase tracking-wider">
                  {isPopupPlacement(placement) ? 'Live Pop-Up Overlay Preview' : 'Live Banner Preview'}
                </span>
                <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                      previewDevice === 'desktop'
                        ? 'bg-[#102A43] text-white'
                        : 'text-slate-600 hover:text-[#102A43]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                      previewDevice === 'mobile'
                        ? 'bg-[#102A43] text-white'
                        : 'text-slate-600 hover:text-[#102A43]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Mobile
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#102A43]/75 p-4 sm:p-6 flex items-center justify-center">
                <div
                  className={`mx-auto transition-all w-full ${
                    previewDevice === 'mobile' ? 'max-w-[320px]' : 'max-w-[460px]'
                  }`}
                >
                  {isPopupPlacement(placement) ? (
                    <InterstitialAdCard ad={previewAdModel} isPreview />
                  ) : (
                    <BannerAdCard ad={previewAdModel} isPreview />
                  )}
                </div>
              </div>

              <div className="text-[11px] text-slate-500 space-y-1">
                <p>
                  Priority: <strong>{getPriorityLabel(priority)}</strong> · Daily Cap:{' '}
                  <strong>{maxImpressionsPerDay}/user/day</strong> · Target:{' '}
                  <strong>{AD_DEVICE_LABELS[deviceTarget]}</strong>
                </p>
                <p>
                  Pages:{' '}
                  <strong>
                    {targetPages.includes('all')
                      ? 'All eligible public pages'
                      : targetPages.map((p) => AD_TARGET_PAGE_LABELS[p]).join(', ')}
                  </strong>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search advertiser, headline, or description..."
          className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-[#08A66A] focus:outline-none"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | 'popup' | 'banner')}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white md:w-44"
        >
          <option value="all">All Ad Types</option>
          <option value="popup">Popup (10s)</option>
          <option value="banner">Banner Ads</option>
        </select>
        <select
          value={mediaFilter}
          onChange={(e) => setMediaFilter(e.target.value as 'all' | AdMediaType)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white md:w-44"
        >
          <option value="all">All Media Types</option>
          <option value="image">Images Only</option>
          <option value="video">Videos Only</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as 'all' | 'active' | 'paused' | 'expired' | 'archived' | 'draft'
            )
          }
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white md:w-44"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="expired">Expired</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Campaigns List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading advertisements...</div>
        ) : loadError ? (
          <div className="p-8 text-center text-sm text-red-600">{loadError}</div>
        ) : filteredAds.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Megaphone className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="type-card-title text-base text-[#102A43]">
              No advertisements found
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Create your first timed pop-up advertisement campaign with image or video media,
              page targeting, and daily frequency limits.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="px-4 py-2 rounded-lg bg-[#08A66A] text-white text-xs font-semibold"
            >
              + Create Advertisement
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Campaign Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredAds.map((ad) => {
                const expired = isAdExpired(ad);
                const live = isAdCurrentlyActive(ad);
                return (
                  <div key={ad.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {ad.mediaType === 'video' ? (
                          <div className="relative w-12 h-9 rounded-md bg-[#102A43] text-white flex items-center justify-center border border-slate-200 overflow-hidden shrink-0">
                            {ad.posterUrl ? (
                              <>
                                <img
                                  src={ad.posterUrl}
                                  alt={ad.title}
                                  className="w-full h-full object-cover opacity-80"
                                />
                                <Film className="w-3.5 h-3.5 text-[#08A66A] absolute" />
                              </>
                            ) : (
                              <Film className="w-4 h-4 text-[#08A66A]" />
                            )}
                          </div>
                        ) : (
                          <img
                            src={ad.imageUrl}
                            alt={ad.title}
                            className="w-12 h-9 rounded-md object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#102A43] truncate">{ad.title}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {ad.advertiserName} · {getAdTypeLabel(ad.placement)} ·{' '}
                            {ad.mediaType === 'video' ? `Video (${ad.durationSeconds ?? 15}s)` : 'Image'}
                          </p>
                        </div>
                      </div>
                      {expired ? (
                        <span className="text-xs font-semibold text-red-600 shrink-0">Expired</span>
                      ) : live ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#08A66A] shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Active
                        </span>
                      ) : (
                        <span className="text-xs font-semibold capitalize text-amber-700 shrink-0">
                          {ad.status}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#F4F7FA] p-2.5 text-center text-xs tabular-nums">
                      <div>
                        <p className="text-[10px] text-slate-500">Views</p>
                        <p className="font-semibold text-[#102A43]">
                          {ad.impressionsCount.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Clicks</p>
                        <p className="font-semibold text-[#102A43]">
                          {ad.clicksCount.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">CTR</p>
                        <p className="font-semibold text-[#08A66A]">
                          {computeCtrPercent(ad.impressionsCount, ad.clicksCount)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        Ends {new Date(ad.expiresAt).toLocaleDateString()}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {ad.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ad, 'paused')}
                            title="Pause advertisement"
                            className="p-2 rounded-md border border-slate-200 text-slate-600 hover:text-amber-700 hover:bg-amber-50 min-h-[38px] min-w-[38px] flex items-center justify-center"
                          >
                            <PauseCircle className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ad, 'active')}
                            title="Activate advertisement"
                            className="p-2 rounded-md border border-slate-200 text-slate-600 hover:text-[#08A66A] hover:bg-[#EAF8F2] min-h-[38px] min-w-[38px] flex items-center justify-center"
                          >
                            <PlayCircle className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditForm(ad)}
                          title="Edit advertisement"
                          className="p-2 rounded-md border border-slate-200 text-slate-600 hover:text-[#102A43] hover:bg-slate-100 min-h-[38px] min-w-[38px] flex items-center justify-center"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === ad.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteAd(ad)}
                            className="px-2.5 py-1.5 rounded-md bg-red-600 text-white text-xs font-semibold min-h-[38px]"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(ad.id)}
                            title="Delete advertisement"
                            className="p-2 rounded-md border border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50 min-h-[38px] min-w-[38px] flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F4F7FA] text-xs font-semibold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Campaign</th>
                    <th className="px-4 py-3">Priority & Rules</th>
                    <th className="px-4 py-3">Schedule</th>
                    <th className="px-4 py-3 text-right">Impressions</th>
                    <th className="px-4 py-3 text-right">Clicks / CTR</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAds.map((ad) => {
                    const expired = isAdExpired(ad);
                    const live = isAdCurrentlyActive(ad);

                    return (
                      <tr key={ad.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            {ad.mediaType === 'video' ? (
                              <div className="relative w-12 h-9 rounded-md bg-[#102A43] text-white flex items-center justify-center border border-slate-200 overflow-hidden shrink-0">
                                {ad.posterUrl ? (
                                  <>
                                    <img
                                      src={ad.posterUrl}
                                      alt={ad.title}
                                      className="w-full h-full object-cover opacity-80"
                                    />
                                    <Film className="w-3.5 h-3.5 text-[#08A66A] absolute" />
                                  </>
                                ) : (
                                  <Film className="w-4 h-4 text-[#08A66A]" />
                                )}
                              </div>
                            ) : (
                              <img
                                src={ad.imageUrl}
                                alt={ad.title}
                                className="w-12 h-9 rounded-md object-cover border border-slate-200 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-[#102A43] truncate max-w-[220px]">
                                {ad.title}
                              </p>
                              <p className="text-xs text-slate-500 truncate max-w-[220px]">
                                {ad.advertiserName} · {getAdTypeLabel(ad.placement)} ·{' '}
                                {ad.mediaType === 'video'
                                  ? `Video (${ad.durationSeconds ?? 15}s)`
                                  : 'Image'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-700 whitespace-nowrap">
                          <p className="font-semibold text-[#102A43]">
                            {getPriorityLabel(ad.priority)} · Max {ad.maxImpressionsPerDay}/day
                          </p>
                          <p className="text-slate-500 mt-0.5">
                            {AD_DEVICE_LABELS[ad.deviceTarget]} ·{' '}
                            {ad.targetPages.includes('all')
                              ? 'All public pages'
                              : `${ad.targetPages.length} ${ad.targetPages.length === 1 ? 'page' : 'pages'}`}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          <p>Start: {new Date(ad.startsAt).toLocaleDateString()}</p>
                          <p className={expired ? 'text-red-600 font-semibold' : ''}>
                            End: {new Date(ad.expiresAt).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-right font-semibold text-[#102A43] tabular-nums">
                          {ad.impressionsCount.toLocaleString()}
                        </td>
                        <td className="px-4 py-4 text-right text-xs tabular-nums whitespace-nowrap">
                          <p className="font-semibold text-[#102A43]">
                            {ad.clicksCount.toLocaleString()} clicks
                          </p>
                          <p className="text-[#08A66A] font-semibold">
                            {computeCtrPercent(ad.impressionsCount, ad.clicksCount)}
                          </p>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          {expired ? (
                            <span className="text-xs font-semibold text-red-600">Expired</span>
                          ) : live ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#08A66A]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Active
                            </span>
                          ) : (
                            <span className="text-xs font-semibold capitalize text-amber-700">
                              {ad.status}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {ad.status === 'active' ? (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(ad, 'paused')}
                                title="Pause advertisement"
                                className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-amber-700 hover:bg-amber-50"
                              >
                                <PauseCircle className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(ad, 'active')}
                                title="Activate advertisement"
                                className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-[#08A66A] hover:bg-[#EAF8F2]"
                              >
                                <PlayCircle className="w-4 h-4" />
                              </button>
                            )}

                            {ad.status !== 'archived' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(ad, 'archived')}
                                title="Archive advertisement"
                                className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-[#102A43] hover:bg-slate-100"
                              >
                                <Archive className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditForm(ad)}
                              title="Edit advertisement"
                              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-[#102A43] hover:bg-slate-100"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            {confirmDeleteId === ad.id ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteAd(ad)}
                                className="px-2.5 py-1 rounded-md bg-red-600 text-white text-xs font-semibold"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(ad.id)}
                                title="Delete advertisement"
                                className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
