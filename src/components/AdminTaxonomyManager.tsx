import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Check,
  Edit3,
  FolderTree,
  Layers,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { JobTitleOption, Sector, Subcategory } from '../types/database';

export const AdminTaxonomyManager: React.FC = () => {
  const {
    sectors,
    subcategories,
    jobTitles,
    taxonomyLoading,
    taxonomyMigrationPending,
    sectorJobCounts,
    subcategoryJobCounts,
    createSector,
    updateSector,
    deleteSector,
    createSubcategory,
    updateSubcategory,
    deleteSubcategory,
    createJobTitle,
    updateJobTitle,
    deleteJobTitle,
  } = useApp();

  const [selectedSectorId, setSelectedSectorId] = useState<string>('');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string>('');

  // Column searches
  const [sectorQuery, setSectorQuery] = useState('');
  const [subQuery, setSubQuery] = useState('');
  const [titleQuery, setTitleQuery] = useState('');

  // Add forms
  const [newSectorName, setNewSectorName] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [newTitleName, setNewTitleName] = useState('');
  const [submitting, setSubmitting] = useState<'sector' | 'sub' | 'title' | null>(null);

  // Edit states
  const [editingSector, setEditingSector] = useState<{
    id: string;
    name: string;
    sortOrder: number;
    isActive: boolean;
  } | null>(null);
  const [editingSub, setEditingSub] = useState<{
    id: string;
    name: string;
    sortOrder: number;
    isActive: boolean;
  } | null>(null);
  const [editingTitle, setEditingTitle] = useState<{
    id: string;
    title: string;
    sortOrder: number;
    isActive: boolean;
  } | null>(null);

  // Inline delete confirmations (no window.confirm)
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'sector' | 'sub' | 'title';
    id: string;
  } | null>(null);

  // Keep valid selectedSectorId
  useEffect(() => {
    if (sectors.length === 0) {
      setSelectedSectorId('');
      return;
    }
    if (!selectedSectorId || !sectors.some((s) => s.id === selectedSectorId)) {
      setSelectedSectorId(sectors[0].id);
    }
  }, [sectors, selectedSectorId]);

  const sectorSubcategories = useMemo(
    () => subcategories.filter((sub) => sub.sectorId === selectedSectorId),
    [selectedSectorId, subcategories]
  );

  // Keep valid selectedSubcategoryId within selectedSectorId
  useEffect(() => {
    if (sectorSubcategories.length === 0) {
      setSelectedSubcategoryId('');
      return;
    }
    if (!selectedSubcategoryId || !sectorSubcategories.some((s) => s.id === selectedSubcategoryId)) {
      setSelectedSubcategoryId(sectorSubcategories[0].id);
    }
  }, [sectorSubcategories, selectedSubcategoryId]);

  const subcategoryTitles = useMemo(
    () => jobTitles.filter((jt) => jt.subcategoryId === selectedSubcategoryId),
    [jobTitles, selectedSubcategoryId]
  );

  const subCountBySector = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const sub of subcategories) {
      counts[sub.sectorId] = (counts[sub.sectorId] || 0) + 1;
    }
    return counts;
  }, [subcategories]);

  const titleCountBySub = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const jt of jobTitles) {
      counts[jt.subcategoryId] = (counts[jt.subcategoryId] || 0) + 1;
    }
    return counts;
  }, [jobTitles]);

  const filteredSectors = useMemo(() => {
    const q = sectorQuery.trim().toLowerCase();
    if (!q) return sectors;
    return sectors.filter((s) => s.name.toLowerCase().includes(q));
  }, [sectorQuery, sectors]);

  const filteredSubcategories = useMemo(() => {
    const q = subQuery.trim().toLowerCase();
    if (!q) return sectorSubcategories;
    return sectorSubcategories.filter((s) => s.name.toLowerCase().includes(q));
  }, [sectorSubcategories, subQuery]);

  const filteredTitles = useMemo(() => {
    const q = titleQuery.trim().toLowerCase();
    if (!q) return subcategoryTitles;
    return subcategoryTitles.filter((t) => t.title.toLowerCase().includes(q));
  }, [subcategoryTitles, titleQuery]);

  const selectedSector = sectors.find((s) => s.id === selectedSectorId) || null;
  const selectedSubcategory =
    sectorSubcategories.find((s) => s.id === selectedSubcategoryId) || null;

  const handleAddSector = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSectorName.trim();
    if (!clean) return;
    setSubmitting('sector');
    try {
      const nextSort =
        sectors.length > 0 ? Math.max(...sectors.map((s) => s.sortOrder)) + 1 : 1;
      const created = await createSector({ name: clean, sortOrder: nextSort, isActive: true });
      if (created) {
        setNewSectorName('');
        setSelectedSectorId(created.id);
      }
    } finally {
      setSubmitting(null);
    }
  };

  const handleSaveSectorEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSector || !editingSector.name.trim()) return;
    const updated = await updateSector(editingSector.id, {
      name: editingSector.name.trim(),
      sortOrder: editingSector.sortOrder,
      isActive: editingSector.isActive,
    });
    if (updated) setEditingSector(null);
  };

  const handleAddSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSubName.trim();
    if (!clean || !selectedSectorId) return;
    setSubmitting('sub');
    try {
      const nextSort =
        sectorSubcategories.length > 0
          ? Math.max(...sectorSubcategories.map((s) => s.sortOrder)) + 1
          : 1;
      const created = await createSubcategory({
        sectorId: selectedSectorId,
        name: clean,
        sortOrder: nextSort,
        isActive: true,
      });
      if (created) {
        setNewSubName('');
        setSelectedSubcategoryId(created.id);
      }
    } finally {
      setSubmitting(null);
    }
  };

  const handleSaveSubEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSub || !editingSub.name.trim()) return;
    const updated = await updateSubcategory(editingSub.id, {
      name: editingSub.name.trim(),
      sortOrder: editingSub.sortOrder,
      isActive: editingSub.isActive,
    });
    if (updated) setEditingSub(null);
  };

  const handleAddTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitleName.trim();
    if (!clean || !selectedSubcategoryId) return;
    setSubmitting('title');
    try {
      const nextSort =
        subcategoryTitles.length > 0
          ? Math.max(...subcategoryTitles.map((t) => t.sortOrder)) + 1
          : 1;
      const created = await createJobTitle({
        subcategoryId: selectedSubcategoryId,
        title: clean,
        sortOrder: nextSort,
        isActive: true,
      });
      if (created) {
        setNewTitleName('');
      }
    } finally {
      setSubmitting(null);
    }
  };

  const handleSaveTitleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTitle || !editingTitle.title.trim()) return;
    const updated = await updateJobTitle(editingTitle.id, {
      title: editingTitle.title.trim(),
      sortOrder: editingTitle.sortOrder,
      isActive: editingTitle.isActive,
    });
    if (updated) setEditingTitle(null);
  };

  const startEditSector = (sec: Sector) => {
    setConfirmDelete(null);
    setEditingSector({
      id: sec.id,
      name: sec.name,
      sortOrder: sec.sortOrder,
      isActive: sec.isActive,
    });
  };

  const startEditSub = (sub: Subcategory) => {
    setConfirmDelete(null);
    setEditingSub({
      id: sub.id,
      name: sub.name,
      sortOrder: sub.sortOrder,
      isActive: sub.isActive,
    });
  };

  const startEditTitle = (jt: JobTitleOption) => {
    setConfirmDelete(null);
    setEditingTitle({
      id: jt.id,
      title: jt.title,
      sortOrder: jt.sortOrder,
      isActive: jt.isActive,
    });
  };

  return (
    <div className="space-y-5">
      {taxonomyMigrationPending && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Taxonomy Database Migration Pending</p>
            <p className="mt-1 text-amber-900 leading-relaxed">
              The relational <code className="font-mono">sectors</code>,{' '}
              <code className="font-mono">subcategories</code>, and{' '}
              <code className="font-mono">job_titles</code> tables are not yet provisioned in
              Supabase. Execute{' '}
              <code className="font-mono">supabase/migrations/008_sectors_subcategories_titles.sql</code>{' '}
              in your Supabase SQL Editor and click <strong>Refresh Data</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Taxonomy Summary KPI Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Employment Sectors</p>
          <p className="text-xl sm:text-2xl font-semibold text-[#102A43] tabular-nums mt-0.5">
            {sectors.length}
          </p>
          <p className="text-[11px] text-[#08A66A] mt-0.5 tabular-nums">
            {sectors.filter((s) => s.isActive).length} active
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Subcategories</p>
          <p className="text-xl sm:text-2xl font-semibold text-[#102A43] tabular-nums mt-0.5">
            {subcategories.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {subcategories.filter((s) => s.isActive).length} active
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Standard Job Titles</p>
          <p className="text-xl sm:text-2xl font-semibold text-[#102A43] tabular-nums mt-0.5">
            {jobTitles.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {jobTitles.filter((t) => t.isActive).length} active
          </p>
        </div>
      </div>

      {/* 3-Column Master-Detail Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Column 1: Employment Sectors */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-200 bg-[#F4F7FA]/70">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#102A43] flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-[#08A66A]" />
                1. Employment Sectors
              </h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {sectors.length}
              </span>
            </div>

            <form onSubmit={handleAddSector} className="mt-3 flex gap-2">
              <input
                type="text"
                value={newSectorName}
                onChange={(e) => setNewSectorName(e.target.value)}
                placeholder="New sector name..."
                disabled={taxonomyMigrationPending}
                className="flex-1 min-w-0 h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#102A43] focus:border-[#08A66A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting === 'sector' || !newSectorName.trim() || taxonomyMigrationPending}
                className="h-9 px-3 rounded-lg bg-[#08A66A] hover:bg-[#068957] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            <div className="relative mt-2.5">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={sectorQuery}
                onChange={(e) => setSectorQuery(e.target.value)}
                placeholder="Filter sectors..."
                className="w-full h-8 pl-8 pr-3 rounded-md border border-slate-200 bg-white text-xs text-[#102A43] focus:border-[#00182D] focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {taxonomyLoading && sectors.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 text-center">Loading sectors...</p>
            ) : filteredSectors.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 text-center">No sectors match your filter.</p>
            ) : (
              filteredSectors.map((sec) => {
                const isSelected = sec.id === selectedSectorId;
                const isEditing = editingSector?.id === sec.id;
                const isConfirming =
                  confirmDelete?.kind === 'sector' && confirmDelete.id === sec.id;
                const subCount = subCountBySector[sec.id] || 0;
                const jobCount = sectorJobCounts[sec.id] ?? sectorJobCounts[sec.name] ?? 0;

                if (isEditing && editingSector) {
                  return (
                    <form
                      key={sec.id}
                      onSubmit={handleSaveSectorEdit}
                      className="p-3 bg-[#F4F7FA] space-y-2.5"
                    >
                      <input
                        type="text"
                        value={editingSector.name}
                        onChange={(e) =>
                          setEditingSector({ ...editingSector, name: e.target.value })
                        }
                        className="w-full h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#102A43]"
                      />
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label className="inline-flex items-center gap-1.5 text-slate-600">
                          Order
                          <input
                            type="number"
                            value={editingSector.sortOrder}
                            onChange={(e) =>
                              setEditingSector({
                                ...editingSector,
                                sortOrder: Number(e.target.value) || 0,
                              })
                            }
                            className="w-16 h-7 rounded border border-slate-300 bg-white px-2 text-xs font-mono"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingSector.isActive}
                            onChange={(e) =>
                              setEditingSector({ ...editingSector, isActive: e.target.checked })
                            }
                            className="accent-[#08A66A]"
                          />
                          Active
                        </label>
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingSector(null)}
                          className="px-2.5 py-1 rounded border border-slate-300 bg-white text-xs text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-2.5 py-1 rounded bg-[#08A66A] text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          Save
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={sec.id}
                    className={`p-3 transition-colors ${
                      isSelected ? 'bg-[#EAF8F2]/80 border-l-2 border-l-[#08A66A]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedSectorId(sec.id)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <p className="text-xs sm:text-sm font-semibold text-[#102A43] truncate">
                          {sec.name}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {subCount} subcategories · {jobCount} live jobs
                          {!sec.isActive && (
                            <span className="ml-1.5 text-amber-700 font-semibold">· Hidden</span>
                          )}
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditSector(sec)}
                          aria-label={`Edit ${sec.name}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-[#102A43] hover:bg-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                void deleteSector(sec.id);
                                setConfirmDelete(null);
                              }}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(null)}
                              aria-label="Cancel delete"
                              className="p-1 rounded text-slate-500 hover:bg-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'sector', id: sec.id })}
                            aria-label={`Delete ${sec.name}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Column 2: Subcategories */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-200 bg-[#F4F7FA]/70">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#102A43] flex items-center gap-2 truncate">
                <Layers className="w-4 h-4 text-[#08A66A] shrink-0" />
                <span className="truncate">
                  2. {selectedSector ? selectedSector.name : 'Subcategories'}
                </span>
              </h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                {sectorSubcategories.length}
              </span>
            </div>

            <form onSubmit={handleAddSubcategory} className="mt-3 flex gap-2">
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="New subcategory name..."
                disabled={!selectedSectorId || taxonomyMigrationPending}
                className="flex-1 min-w-0 h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#102A43] disabled:bg-slate-100 focus:border-[#08A66A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={
                  submitting === 'sub' || !newSubName.trim() || !selectedSectorId || taxonomyMigrationPending
                }
                className="h-9 px-3 rounded-lg bg-[#08A66A] hover:bg-[#068957] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            <div className="relative mt-2.5">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={subQuery}
                onChange={(e) => setSubQuery(e.target.value)}
                placeholder="Filter subcategories..."
                className="w-full h-8 pl-8 pr-3 rounded-md border border-slate-200 bg-white text-xs text-[#102A43] focus:border-[#00182D] focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {!selectedSector ? (
              <p className="p-5 text-xs text-slate-500 text-center">
                Select an employment sector to manage its subcategories.
              </p>
            ) : filteredSubcategories.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 text-center">
                No subcategories found for this sector.
              </p>
            ) : (
              filteredSubcategories.map((sub) => {
                const isSelected = sub.id === selectedSubcategoryId;
                const isEditing = editingSub?.id === sub.id;
                const isConfirming = confirmDelete?.kind === 'sub' && confirmDelete.id === sub.id;
                const titleCount = titleCountBySub[sub.id] || 0;
                const jobCount = subcategoryJobCounts[sub.id] ?? subcategoryJobCounts[sub.name] ?? 0;

                if (isEditing && editingSub) {
                  return (
                    <form
                      key={sub.id}
                      onSubmit={handleSaveSubEdit}
                      className="p-3 bg-[#F4F7FA] space-y-2.5"
                    >
                      <input
                        type="text"
                        value={editingSub.name}
                        onChange={(e) => setEditingSub({ ...editingSub, name: e.target.value })}
                        className="w-full h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#102A43]"
                      />
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label className="inline-flex items-center gap-1.5 text-slate-600">
                          Order
                          <input
                            type="number"
                            value={editingSub.sortOrder}
                            onChange={(e) =>
                              setEditingSub({
                                ...editingSub,
                                sortOrder: Number(e.target.value) || 0,
                              })
                            }
                            className="w-16 h-7 rounded border border-slate-300 bg-white px-2 text-xs font-mono"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingSub.isActive}
                            onChange={(e) =>
                              setEditingSub({ ...editingSub, isActive: e.target.checked })
                            }
                            className="accent-[#08A66A]"
                          />
                          Active
                        </label>
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingSub(null)}
                          className="px-2.5 py-1 rounded border border-slate-300 bg-white text-xs text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-2.5 py-1 rounded bg-[#08A66A] text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          Save
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={sub.id}
                    className={`p-3 transition-colors ${
                      isSelected ? 'bg-[#EAF8F2]/80 border-l-2 border-l-[#08A66A]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedSubcategoryId(sub.id)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <p className="text-xs sm:text-sm font-semibold text-[#102A43] truncate">
                          {sub.name}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {titleCount} job titles · {jobCount} live jobs
                          {!sub.isActive && (
                            <span className="ml-1.5 text-amber-700 font-semibold">· Hidden</span>
                          )}
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditSub(sub)}
                          aria-label={`Edit ${sub.name}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-[#102A43] hover:bg-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                void deleteSubcategory(sub.id);
                                setConfirmDelete(null);
                              }}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(null)}
                              aria-label="Cancel delete"
                              className="p-1 rounded text-slate-500 hover:bg-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'sub', id: sub.id })}
                            aria-label={`Delete ${sub.name}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Column 3: Job Titles */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-200 bg-[#F4F7FA]/70">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#102A43] flex items-center gap-2 truncate">
                <Briefcase className="w-4 h-4 text-[#08A66A] shrink-0" />
                <span className="truncate">
                  3. {selectedSubcategory ? selectedSubcategory.name : 'Job Titles'}
                </span>
              </h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                {subcategoryTitles.length}
              </span>
            </div>

            <form onSubmit={handleAddTitle} className="mt-3 flex gap-2">
              <input
                type="text"
                value={newTitleName}
                onChange={(e) => setNewTitleName(e.target.value)}
                placeholder="New job title..."
                disabled={!selectedSubcategoryId || taxonomyMigrationPending}
                className="flex-1 min-w-0 h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#102A43] disabled:bg-slate-100 focus:border-[#08A66A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={
                  submitting === 'title' ||
                  !newTitleName.trim() ||
                  !selectedSubcategoryId ||
                  taxonomyMigrationPending
                }
                className="h-9 px-3 rounded-lg bg-[#08A66A] hover:bg-[#068957] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            <div className="relative mt-2.5">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={titleQuery}
                onChange={(e) => setTitleQuery(e.target.value)}
                placeholder="Filter job titles..."
                className="w-full h-8 pl-8 pr-3 rounded-md border border-slate-200 bg-white text-xs text-[#102A43] focus:border-[#00182D] focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {!selectedSubcategory ? (
              <p className="p-5 text-xs text-slate-500 text-center">
                Select a subcategory to manage its standard job titles.
              </p>
            ) : filteredTitles.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 text-center">
                No job titles found in this subcategory.
              </p>
            ) : (
              filteredTitles.map((jt) => {
                const isEditing = editingTitle?.id === jt.id;
                const isConfirming = confirmDelete?.kind === 'title' && confirmDelete.id === jt.id;

                if (isEditing && editingTitle) {
                  return (
                    <form
                      key={jt.id}
                      onSubmit={handleSaveTitleEdit}
                      className="p-3 bg-[#F4F7FA] space-y-2.5"
                    >
                      <input
                        type="text"
                        value={editingTitle.title}
                        onChange={(e) =>
                          setEditingTitle({ ...editingTitle, title: e.target.value })
                        }
                        className="w-full h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#102A43]"
                      />
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label className="inline-flex items-center gap-1.5 text-slate-600">
                          Order
                          <input
                            type="number"
                            value={editingTitle.sortOrder}
                            onChange={(e) =>
                              setEditingTitle({
                                ...editingTitle,
                                sortOrder: Number(e.target.value) || 0,
                              })
                            }
                            className="w-16 h-7 rounded border border-slate-300 bg-white px-2 text-xs font-mono"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingTitle.isActive}
                            onChange={(e) =>
                              setEditingTitle({ ...editingTitle, isActive: e.target.checked })
                            }
                            className="accent-[#08A66A]"
                          />
                          Active
                        </label>
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingTitle(null)}
                          className="px-2.5 py-1 rounded border border-slate-300 bg-white text-xs text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-2.5 py-1 rounded bg-[#08A66A] text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          Save
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div key={jt.id} className="p-3 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-medium text-[#102A43] truncate">
                          {jt.title}
                        </p>
                        {!jt.isActive && (
                          <p className="text-[11px] text-amber-700 font-semibold mt-0.5">Hidden</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditTitle(jt)}
                          aria-label={`Edit ${jt.title}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-[#102A43] hover:bg-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                void deleteJobTitle(jt.id);
                                setConfirmDelete(null);
                              }}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(null)}
                              aria-label="Cancel delete"
                              className="p-1 rounded text-slate-500 hover:bg-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'title', id: jt.id })}
                            aria-label={`Delete ${jt.title}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
