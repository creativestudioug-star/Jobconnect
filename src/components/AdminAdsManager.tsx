import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BarChart3,
  CheckCircle2,
  Database,
  Edit3,
  Eye,
  ImagePlus,
  Megaphone,
  Monitor,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  Plus,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  AdDeviceTarget,
  AdPlacement,
  AdStatus,
  Advertisement,
} from '../types/database';
import { adService } from '../services/adService';
import {
  AD_DEVICE_LABELS,
  AD_PLACEMENT_LABELS,
  computeCtrPercent,
  isAdCurrentlyActive,
  isAdExpired,
  validateAdImageFile,
  validateAdSchedule,
  validateDestinationUrl,
} from '../services/adValidation';
import { useApp } from '../context/AppContext';
import { AdPreviewCard } from './AdSlot';
import { CAREER_BANNER_IMAGE_URL } from '../data/constants';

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

export const AdminAdsManager: React.FC = () => {
  const { pushToast } = useApp();

  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused' | 'expired' | 'archived' | 'draft'>('all');
  const [placementFilter, setPlacementFilter] = useState<'all' | AdPlacement>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form / Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [advertiserName, setAdvertiserName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageStoragePath, setImageStoragePath] = useState<string | undefined>(undefined);
  const [placement, setPlacement] = useState<AdPlacement>('homepage_banner');
  const [deviceTarget, setDeviceTarget] = useState<AdDeviceTarget>('both');
  const [status, setStatus] = useState<AdStatus>('active');
  const [startsAt, setStartsAt] = useState(defaultStartDatetime);
  const [expiresAt, setExpiresAt] = useState(defaultExpiryDatetime);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadAds = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError('');
      const list = await adService.fetchAllAds();
      setAds(list);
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
    setDestinationUrl('');
    setImageUrl('');
    setImageStoragePath(undefined);
    setPlacement('homepage_banner');
    setDeviceTarget('both');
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
    setEditingId(ad.id);
    setAdvertiserName(ad.advertiserName);
    setTitle(ad.title);
    setDescription(ad.description);
    setDestinationUrl(ad.destinationUrl);
    setImageUrl(ad.imageUrl);
    setImageStoragePath(ad.imageStoragePath);
    setPlacement(ad.placement);
    setDeviceTarget(ad.deviceTarget);
    setStatus(ad.status);
    setStartsAt(toDatetimeLocalValue(ad.startsAt));
    setExpiresAt(toDatetimeLocalValue(ad.expiresAt));
    setFormError('');
    setEditorOpen(true);
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateAdImageFile(file);
    if (!validation.valid) {
      setFormError(validation.error || 'Invalid image file.');
      return;
    }

    try {
      setFormError('');
      setUploadingImage(true);
      const uploaded = await adService.uploadAdImage(file);
      setImageUrl(uploaded.imageUrl);
      setImageStoragePath(uploaded.imageStoragePath);
      pushToast('Creative uploaded', 'Image uploaded to Supabase Storage.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingImage(false);
    }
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
    if (!imageUrl) {
      setFormError('Please upload a PNG, JPG, JPEG, or WebP advertisement image.');
      return;
    }

    try {
      setFormError('');
      setSaving(true);
      const payload = {
        advertiserName: advertiserName.trim(),
        title: title.trim(),
        description: description.trim(),
        destinationUrl: urlCheck.normalizedUrl!,
        imageUrl,
        imageStoragePath,
        placement,
        deviceTarget,
        status,
        startsAt: new Date(startsAt).toISOString(),
        expiresAt: new Date(expiresAt).toISOString(),
      };

      if (editingId) {
        await adService.updateAd(editingId, payload);
        pushToast('Advertisement updated', 'Campaign changes saved.');
      } else {
        await adService.createAd(payload);
        pushToast('Advertisement created', 'Campaign added to Advertisement Manager.');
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

    const byPlacement = (Object.keys(AD_PLACEMENT_LABELS) as AdPlacement[]).map((key) => {
      const group = ads.filter((a) => a.placement === key);
      const imp = group.reduce((s, a) => s + a.impressionsCount, 0);
      const clk = group.reduce((s, a) => s + a.clicksCount, 0);
      return {
        placement: key,
        label: AD_PLACEMENT_LABELS[key],
        campaigns: group.length,
        impressions: imp,
        clicks: clk,
        ctr: computeCtrPercent(imp, clk),
      };
    });

    return {
      totalImpressions,
      totalClicks,
      overallCtr: computeCtrPercent(totalImpressions, totalClicks),
      activeCount,
      expiredCount,
      byPlacement,
    };
  }, [ads]);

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
      if (placementFilter !== 'all' && ad.placement !== placementFilter) return false;
      if (q && !`${ad.advertiserName} ${ad.title} ${ad.description}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [ads, statusFilter, placementFilter, searchQuery]);

  const previewAdModel: Advertisement = {
    id: editingId || 'preview',
    advertiserName: advertiserName || 'Advertiser Name',
    title: title || 'Your Advertisement Headline Appears Here',
    description:
      description ||
      'Preview your campaign copy, image framing, and Sponsored badge before publishing live.',
    destinationUrl: destinationUrl || 'https://jobconnect.ug',
    imageUrl: imageUrl || CAREER_BANNER_IMAGE_URL,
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
            <h2 className="font-display text-lg font-bold text-[#102A43]">
              Advertisement Management & Analytics
            </h2>
          </div>
          <p className="text-xs text-slate-600 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-slate-400" />
            {adService.isSupabaseLive()
              ? 'Connected to Supabase PostgreSQL & Storage (RLS enforced)'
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

      {/* Advertising Performance KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-slate-400" />
            Total Impressions
          </p>
          <p className="font-mono text-2xl font-bold text-[#102A43] tabular-nums mt-1">
            {analytics.totalImpressions.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <MousePointerClick className="w-3.5 h-3.5 text-slate-400" />
            Total Clicks
          </p>
          <p className="font-mono text-2xl font-bold text-[#102A43] tabular-nums mt-1">
            {analytics.totalClicks.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-[#08A66A]" />
            Click-Through Rate
          </p>
          <p className="font-mono text-2xl font-bold text-[#08A66A] tabular-nums mt-1">
            {analytics.overallCtr}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Active / Expired</p>
          <p className="font-mono text-2xl font-bold text-[#102A43] tabular-nums mt-1">
            {analytics.activeCount}{' '}
            <span className="text-sm font-medium text-slate-400">/ {analytics.expiredCount} exp</span>
          </p>
        </div>
      </div>

      {/* Placement Performance Breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
        <h3 className="font-display text-sm font-bold text-[#102A43] mb-4">
          Performance by Placement Slot
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {analytics.byPlacement.map((row) => (
            <div key={row.placement} className="rounded-lg bg-[#F4F7FA] border border-slate-200 p-3.5">
              <p className="text-xs font-semibold text-[#102A43] truncate">{row.label}</p>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {row.campaigns} {row.campaigns === 1 ? 'ad' : 'ads'}
              </p>
              <div className="mt-2.5 flex items-baseline justify-between text-xs tabular-nums">
                <span className="text-slate-600">{row.impressions} imp</span>
                <span className="font-bold text-[#08A66A]">{row.ctr} CTR</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create / Edit Advertisement Drawer + Live Preview */}
      {editorOpen && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#102A43]">
                {editingId ? 'Edit Advertisement' : 'Create New Advertisement'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload a creative (PNG, JPG, JPEG, WebP), configure placement, and preview before
                publishing.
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Campaign Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AdStatus)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#08A66A] focus:outline-none"
                  >
                    <option value="active">Active (Live when within schedule)</option>
                    <option value="paused">Paused</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Concise message shown beside the ad creative..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Placement Slot
                  </label>
                  <select
                    value={placement}
                    onChange={(e) => setPlacement(e.target.value as AdPlacement)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#08A66A] focus:outline-none"
                  >
                    {(Object.keys(AD_PLACEMENT_LABELS) as AdPlacement[]).map((key) => (
                      <option key={key} value={key}>
                        {AD_PLACEMENT_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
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

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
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

              {/* Creative Upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Advertisement Image (PNG, JPG, JPEG, WebP · Max 5 MB)
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border-2 border-dashed border-slate-300 bg-[#F4F7FA]">
                  <div className="flex items-center gap-3 min-w-0">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt="Uploaded creative thumbnail"
                        className="w-14 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#102A43] truncate">
                        {imageUrl ? 'Creative image attached' : 'Select an image file to upload'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {adService.isSupabaseLive()
                          ? 'Uploads directly to Supabase Storage'
                          : 'Supabase Storage required to upload creatives'}
                      </p>
                    </div>
                  </div>
                  <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-xs font-semibold shrink-0">
                    <ImagePlus className="w-3.5 h-3.5" />
                    {uploadingImage ? 'Uploading...' : imageUrl ? 'Replace Image' : 'Upload Image'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      onChange={handleImageFileSelect}
                      disabled={uploadingImage}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-red-600" role="alert">
                  {formError}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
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

            {/* Right: Live Advertisement Preview */}
            <div className="xl:col-span-5 bg-[#F4F7FA] rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#102A43] uppercase tracking-wider">
                  Live Placement Preview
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

              <div
                className={`mx-auto transition-all ${
                  previewDevice === 'mobile' ? 'max-w-[340px]' : 'w-full'
                }`}
              >
                <AdPreviewCard ad={previewAdModel} placement={placement} isPreview />
              </div>

              <p className="text-[11px] text-slate-500">
                Target: <strong>{AD_DEVICE_LABELS[deviceTarget]}</strong> · Slot:{' '}
                <strong>{AD_PLACEMENT_LABELS[placement]}</strong>
              </p>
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
          value={placementFilter}
          onChange={(e) => setPlacementFilter(e.target.value as 'all' | AdPlacement)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white md:w-48"
        >
          <option value="all">All Placements</option>
          {(Object.keys(AD_PLACEMENT_LABELS) as AdPlacement[]).map((key) => (
            <option key={key} value={key}>
              {AD_PLACEMENT_LABELS[key]}
            </option>
          ))}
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
            <h3 className="font-display text-base font-bold text-[#102A43]">
              No advertisements found
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Create your first advertisement campaign to display sponsored banners, sidebar ads, or
              featured employer promotions across JobConnect.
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F7FA] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Campaign</th>
                  <th className="px-4 py-3">Placement & Device</th>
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
                        <div className="flex items-center gap-3 min-w-[210px]">
                          <img
                            src={ad.imageUrl}
                            alt={ad.title}
                            className="w-12 h-9 rounded-md object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#102A43] truncate max-w-[220px]">
                              {ad.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate max-w-[220px]">
                              {ad.advertiserName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-700 whitespace-nowrap">
                        <p className="font-semibold text-[#102A43]">
                          {AD_PLACEMENT_LABELS[ad.placement]}
                        </p>
                        <p className="text-slate-500 mt-0.5">{AD_DEVICE_LABELS[ad.deviceTarget]}</p>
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
        )}
      </div>
    </div>
  );
};
