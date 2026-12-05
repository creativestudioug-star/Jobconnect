import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Briefcase,
  Building2,
  Clock,
  LayoutGrid,
  List,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { JOB_CATEGORIES, POPULAR_SEARCHES, UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { EmploymentType, JobListing } from '../types/database';
import { JobCard } from '../components/JobCard';
import { ApplyModal } from '../components/ApplyModal';
import { CompanyLogo } from '../components/BrandMark';
import { JobCategoryDropdown } from '../components/JobCategoryDropdown';
import { BannerAdSlot } from '../components/BannerAdSlot';

const EMPLOYMENT_TYPES: Array<'All' | EmploymentType> = [
  'All',
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
  'Remote',
];

const PAGE_SIZE = 8;

export const BrowseJobsPage: React.FC = () => {
  const { jobs, companies, dataLoading, dataError, searchIntent, setSearchIntent, navigate } =
    useApp();

  const [keyword, setKeyword] = useState(searchIntent.keyword || '');
  const [location, setLocation] = useState(searchIntent.location || 'All Locations');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    searchIntent.category && searchIntent.category !== 'All' ? [searchIntent.category] : []
  );
  const [employmentType, setEmploymentType] = useState<'All' | EmploymentType>('All');
  const [minSalary, setMinSalary] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'recent' | 'salary'>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'row'>('grid');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [isFiltering, setIsFiltering] = useState(false);
  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);

  useEffect(() => {
    if (searchIntent.keyword || searchIntent.location || searchIntent.category) {
      if (searchIntent.keyword !== undefined) setKeyword(searchIntent.keyword);
      if (searchIntent.location) setLocation(searchIntent.location);
      if (searchIntent.category && searchIntent.category !== 'All') {
        setSelectedCategories([searchIntent.category]);
      }
      setVisibleCount(PAGE_SIZE);
      setSearchIntent({});
    }
  }, [searchIntent, setSearchIntent]);

  const triggerBriefLoad = () => {
    setVisibleCount(PAGE_SIZE);
    setIsFiltering(true);
    window.setTimeout(() => setIsFiltering(false), 160);
  };

  const approvedJobs = useMemo(
    () => jobs.filter((j) => j.approvalStatus === 'approved'),
    [jobs]
  );

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of JOB_CATEGORIES) {
      map[cat] = approvedJobs.filter((j) => j.category === cat).length;
    }
    return map;
  }, [approvedJobs]);

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return approvedJobs
      .filter((job) => {
        const company = companies.find((c) => c.id === job.companyId);
        if (q) {
          const haystack =
            `${job.title} ${job.category} ${job.summary} ${company?.name || ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (location !== 'All Locations' && job.location !== location) return false;
        if (selectedCategories.length > 0 && !selectedCategories.includes(job.category)) {
          return false;
        }
        if (employmentType !== 'All' && job.employmentType !== employmentType) return false;
        if (minSalary > 0 && job.salaryMaxUgx < minSalary) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'salary') return b.salaryMaxUgx - a.salaryMaxUgx;
        return Number(b.featured) - Number(a.featured);
      });
  }, [
    approvedJobs,
    companies,
    keyword,
    location,
    selectedCategories,
    employmentType,
    minSalary,
    sortBy,
  ]);

  const visibleJobs = useMemo(
    () => filteredJobs.slice(0, visibleCount),
    [filteredJobs, visibleCount]
  );

  const recentlyAddedJobs = useMemo(() => approvedJobs.slice(0, 4), [approvedJobs]);

  const featuredCompanies = useMemo(() => companies.slice(0, 3), [companies]);

  const hasActiveFilters =
    Boolean(keyword.trim()) ||
    location !== 'All Locations' ||
    selectedCategories.length > 0 ||
    employmentType !== 'All' ||
    minSalary > 0;

  const clearFilters = () => {
    setKeyword('');
    setLocation('All Locations');
    setSelectedCategories([]);
    setEmploymentType('All');
    setMinSalary(0);
    triggerBriefLoad();
  };

  return (
    <div>
      {/* Full-Bleed Dark Navy Search Header */}
      <section className="bg-[#00182D] text-white py-7 sm:py-9 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#00E879] uppercase tracking-wider">
                Verified Ugandan Job Marketplace
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
                Browse Verified Jobs in Uganda
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-2xl">
                Filter live roles by location, sector, employment type, and monthly compensation in
                UGX.
              </p>
            </div>

            <div className="flex items-center gap-6 text-xs sm:text-sm shrink-0">
              <div>
                <span className="font-mono text-lg font-bold text-[#00E879] tabular-nums">
                  {approvedJobs.length}
                </span>{' '}
                <span className="text-slate-300">Open Roles</span>
              </div>
              <div className="h-4 w-px bg-white/15" aria-hidden="true" />
              <div>
                <span className="font-mono text-lg font-bold text-[#00E879] tabular-nums">
                  {companies.length}
                </span>{' '}
                <span className="text-slate-300">Employers</span>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-5 bg-white rounded-xl p-2 shadow-xl flex flex-col md:flex-row gap-2">
            <div className="flex items-center gap-2.5 px-3 py-2 flex-1 min-w-0">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Search job title, skill, or company name..."
                aria-label="Search jobs"
                className="w-full text-sm text-[#00182D] placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => {
                    setKeyword('');
                    setVisibleCount(PAGE_SIZE);
                  }}
                  aria-label="Clear search text"
                  className="text-slate-400 hover:text-[#00182D]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="hidden md:block w-px bg-slate-200 my-1" aria-hidden="true" />

            <div className="flex items-center gap-2 px-3 py-2 md:w-56">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  triggerBriefLoad();
                }}
                aria-label="Location filter"
                className="w-full text-sm text-[#00182D] bg-transparent focus:outline-none cursor-pointer"
              >
                {UGANDA_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={triggerBriefLoad}
              className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              Find Jobs
            </button>
          </div>

          {/* Popular Quick-Filter Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-medium mr-1">Popular roles:</span>
            {POPULAR_SEARCHES.map((term) => {
              const active = keyword.toLowerCase() === term.toLowerCase();
              return (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setKeyword(active ? '' : term);
                    triggerBriefLoad();
                  }}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#00E879] text-[#00182D] font-bold'
                      : 'bg-[#032542] hover:bg-white/15 border border-white/10 text-slate-100'
                  }`}
                >
                  {term}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content Area: Sidebar Filters + 2-Column Grid */}
      <section className="bg-[#F3F6F8] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sidebar Filter Panel */}
            <aside className="lg:col-span-4 xl:col-span-3 space-y-5 lg:sticky lg:top-20">
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#00182D] flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#047857]" />
                    Refine Search
                  </h2>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="text-xs font-semibold text-[#047857] hover:underline"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="filter-category"
                    className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2"
                  >
                    Sector / Category
                  </label>
                  <JobCategoryDropdown
                    id="filter-category"
                    options={JOB_CATEGORIES}
                    selected={selectedCategories}
                    onChange={(next) => {
                      setSelectedCategories(next);
                      triggerBriefLoad();
                    }}
                    counts={categoryCounts}
                    ariaLabel="Filter jobs by category"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Employment Type
                  </p>
                  <div className="space-y-1">
                    {EMPLOYMENT_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setEmploymentType(type);
                          triggerBriefLoad();
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between ${
                          employmentType === type
                            ? 'bg-[#032542] text-[#00E879] font-semibold'
                            : 'text-slate-700 hover:bg-[#EAF0F4]'
                        }`}
                      >
                        <span>{type}</span>
                        {type !== 'All' && (
                          <span className="font-mono text-xs tabular-nums opacity-75">
                            {approvedJobs.filter((j) => j.employmentType === type).length}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="filter-salary"
                    className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2"
                  >
                    Minimum Monthly Salary
                  </label>
                  <select
                    id="filter-salary"
                    value={minSalary}
                    onChange={(e) => {
                      setMinSalary(Number(e.target.value));
                      triggerBriefLoad();
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-[#00182D] bg-white focus:border-[#00182D] focus:outline-none"
                  >
                    <option value={0}>Any salary</option>
                    <option value={2000000}>UGX 2,000,000+</option>
                    <option value={4000000}>UGX 4,000,000+</option>
                    <option value={6000000}>UGX 6,000,000+</option>
                    <option value={8000000}>UGX 8,000,000+</option>
                  </select>
                </div>
              </div>

              {/* Job Alert Card */}
              <div className="bg-[#00182D] text-white rounded-xl p-5 space-y-3 border border-[#032542]">
                <div className="w-9 h-9 rounded-lg bg-[#032542] text-[#00E879] flex items-center justify-center">
                  <Bell className="w-4 h-4" />
                </div>
                <h3 className="font-display text-base font-bold">Get Instant Job Alerts</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Create a seeker profile and receive notifications when verified employers publish
                  roles matching your skills.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/register/seeker')}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-xs font-bold transition-colors"
                >
                  Create Candidate Profile
                </button>
              </div>
            </aside>

            {/* Results Column */}
            <div className="lg:col-span-8 xl:col-span-9 space-y-5">
              {/* Controls & Active Filters */}
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs px-4 sm:px-5 py-3.5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm text-slate-600">
                    Showing{' '}
                    <span className="font-mono font-bold text-[#00182D] tabular-nums">
                      {visibleJobs.length}
                    </span>{' '}
                    of{' '}
                    <span className="font-mono font-bold text-[#00182D] tabular-nums">
                      {filteredJobs.length}
                    </span>{' '}
                    {filteredJobs.length === 1 ? 'vacancy' : 'vacancies'}
                  </p>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 text-sm">
                      <label htmlFor="sort-jobs" className="text-slate-500 text-xs sm:text-sm">
                        Sort:
                      </label>
                      <select
                        id="sort-jobs"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as 'recent' | 'salary')}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#00182D] bg-white focus:border-[#00182D] focus:outline-none"
                      >
                        <option value="recent">Featured & Most Recent</option>
                        <option value="salary">Highest Salary (UGX)</option>
                      </select>
                    </div>

                    <div
                      className="hidden sm:flex items-center rounded-lg border border-slate-200 p-0.5 bg-[#F3F6F8]"
                      role="group"
                      aria-label="Layout view"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-label="Grid view"
                        aria-pressed={viewMode === 'grid'}
                        className={`p-1.5 rounded-md transition-colors ${
                          viewMode === 'grid'
                            ? 'bg-[#00182D] text-[#00E879]'
                            : 'text-slate-500 hover:text-[#00182D]'
                        }`}
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('row')}
                        aria-label="List view"
                        aria-pressed={viewMode === 'row'}
                        className={`p-1.5 rounded-md transition-colors ${
                          viewMode === 'row'
                            ? 'bg-[#00182D] text-[#00E879]'
                            : 'text-slate-500 hover:text-[#00182D]'
                        }`}
                      >
                        <List className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {hasActiveFilters && (
                  <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500 font-medium">Active filters:</span>
                    {keyword.trim() && (
                      <button
                        type="button"
                        onClick={() => setKeyword('')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EAF0F4] text-[#00182D] font-semibold"
                      >
                        “{keyword}” <X className="w-3 h-3" />
                      </button>
                    )}
                    {location !== 'All Locations' && (
                      <button
                        type="button"
                        onClick={() => setLocation('All Locations')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EAF0F4] text-[#00182D] font-semibold"
                      >
                        {location} <X className="w-3 h-3" />
                      </button>
                    )}
                    {selectedCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setSelectedCategories((prev) => prev.filter((item) => item !== cat));
                          triggerBriefLoad();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EAF0F4] text-[#00182D] font-semibold"
                      >
                        {cat} <X className="w-3 h-3" />
                      </button>
                    ))}
                    {employmentType !== 'All' && (
                      <button
                        type="button"
                        onClick={() => setEmploymentType('All')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EAF0F4] text-[#00182D] font-semibold"
                      >
                        {employmentType} <X className="w-3 h-3" />
                      </button>
                    )}
                    {minSalary > 0 && (
                      <button
                        type="button"
                        onClick={() => setMinSalary(0)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EAF0F4] text-[#00182D] font-semibold"
                      >
                        UGX {(minSalary / 1000000).toFixed(0)}M+ <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <BannerAdSlot />

              {/* Job Listings */}
              {isFiltering || (dataLoading && jobs.length === 0) ? (
                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                  aria-busy="true"
                  aria-label="Loading jobs"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="bg-white rounded-xl border border-slate-200 p-5 animate-pulse space-y-3"
                    >
                      <div className="h-4 w-36 bg-slate-200 rounded" />
                      <div className="h-5 w-56 bg-slate-200 rounded" />
                      <div className="h-4 w-full bg-slate-100 rounded" />
                      <div className="h-9 w-full bg-slate-100 rounded" />
                    </div>
                  ))}
                </div>
              ) : dataError ? (
                <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
                  <h3 className="font-display text-lg font-bold text-[#00182D]">
                    Unable to load vacancies
                  </h3>
                  <p className="text-sm text-red-600 mt-1">{dataError}</p>
                </div>
              ) : filteredJobs.length === 0 ? (
                <div className="space-y-5">
                  <div className="bg-white rounded-xl border border-slate-200/90 p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#00182D]">
                        {approvedJobs.length === 0
                          ? 'No verified vacancies published yet'
                          : 'No matching vacancies found'}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 max-w-xl">
                        {approvedJobs.length === 0
                          ? 'Employers can publish openings directly from their dashboard, or seekers can register for instant alerts.'
                          : 'Broaden your location, category, or minimum salary filter to discover more active roles.'}
                      </p>
                    </div>
                    {hasActiveFilters ? (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                      >
                        Reset All Filters
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate('/register/employer')}
                        className="px-5 py-2.5 rounded-lg bg-[#00182D] hover:bg-[#032542] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Post a Vacancy
                      </button>
                    )}
                  </div>

                  {/* Top Hiring Sectors fallback grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {JOB_CATEGORIES.slice(0, 6).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setSelectedCategories([cat]);
                          triggerBriefLoad();
                        }}
                        className="bg-white rounded-xl border border-slate-200/90 hover:border-[#00182D] p-4 text-left flex items-center justify-between gap-3 transition-colors group"
                      >
                        <div>
                          <p className="font-display text-sm font-bold text-[#00182D] group-hover:text-[#047857]">
                            {cat}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {categoryCounts[cat] || 0} active vacancies
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#00182D]" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div
                    className={
                      viewMode === 'grid'
                        ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                        : 'space-y-3.5'
                    }
                  >
                    {visibleJobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        variant={viewMode}
                        company={companies.find((c) => c.id === job.companyId)}
                        onApplyClick={(target) => setApplyingJob(target)}
                      />
                    ))}
                  </div>

                  {/* Pagination / Load More */}
                  {filteredJobs.length > visibleCount && (
                    <div className="bg-white rounded-xl border border-slate-200/90 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs sm:text-sm text-slate-600">
                        Viewing{' '}
                        <span className="font-mono font-bold text-[#00182D] tabular-nums">
                          {visibleJobs.length}
                        </span>{' '}
                        of{' '}
                        <span className="font-mono font-bold text-[#00182D] tabular-nums">
                          {filteredJobs.length}
                        </span>{' '}
                        matching roles
                      </p>
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                        className="px-5 py-2.5 rounded-lg bg-[#00182D] hover:bg-[#032542] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Load More Vacancies
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Recently Added Jobs Strip */}
              {recentlyAddedJobs.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200/90 p-5">
                  <div className="flex items-center justify-between gap-3 mb-3.5">
                    <h2 className="font-display text-base font-bold text-[#00182D] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#047857]" />
                      Recently Added Jobs
                    </h2>
                    <span className="text-xs text-slate-500">Latest verified postings</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {recentlyAddedJobs.map((job) => {
                      const comp = companies.find((c) => c.id === job.companyId);
                      return (
                        <button
                          key={job.id}
                          type="button"
                          onClick={() => navigate(`/jobs/${job.id}`)}
                          className="text-left rounded-lg border border-slate-200/80 hover:border-[#00182D] bg-[#F3F6F8]/60 hover:bg-white p-3.5 transition-all flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#00182D] truncate">{job.title}</p>
                            <p className="text-xs text-slate-600 truncate mt-0.5">
                              {comp?.name || 'Verified Employer'} · {job.location}
                            </p>
                          </div>
                          <span className="text-xs font-mono font-bold text-[#047857] shrink-0">
                            {job.employmentType}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Popular Employers Band */}
      <section className="bg-[#EAF0F4] py-8 lg:py-10 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#00182D]">
                Popular Employers Hiring Across Uganda
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Inspect company profiles, mission statements, and open departmental vacancies.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/companies')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D] whitespace-nowrap shrink-0"
            >
              <span>Browse all companies</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {featuredCompanies.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {featuredCompanies.map((company) => {
                const openCount = approvedJobs.filter((j) => j.companyId === company.id).length;
                return (
                  <article
                    key={company.id}
                    onClick={() => navigate(`/companies/${company.id}`)}
                    className="bg-white rounded-xl border border-slate-200/90 hover:border-[#00182D] p-5 cursor-pointer transition-all flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CompanyLogo
                        logoKey={company.logoKey}
                        logoUrl={company.logoUrl}
                        name={company.name}
                        brandColor={company.brandColor}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <h3 className="font-display text-sm font-bold text-[#00182D] truncate">
                            {company.name}
                          </h3>
                          {company.verificationStatus === 'verified' && (
                            <ShieldCheck className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          {company.industry} · {company.location}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#047857] whitespace-nowrap shrink-0 tabular-nums">
                      {openCount} open
                    </span>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#00182D] text-[#00E879] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-[#00182D]">
                    Are you hiring in Kampala or upcountry towns?
                  </p>
                  <p className="text-xs text-slate-600">
                    Create your verified company profile to showcase roles directly to candidates.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/register/employer')}
                className="px-4 py-2 rounded-lg bg-[#00182D] text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Register Organization
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Dark Navy Dual CTA Strip */}
      <section className="bg-[#00182D] text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#032542] text-[#00E879] flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Ready for your next role or next great hire?
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Upload your CV for instant 1-click applications or post a vacancy to reach active
                Ugandan professionals.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/register/seeker')}
              className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              Upload Your CV
            </button>
            <button
              type="button"
              onClick={() => navigate('/register/employer')}
              className="px-5 py-2.5 rounded-lg bg-[#032542] hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Post a Job
            </button>
          </div>
        </div>
      </section>

      <ApplyModal
        job={applyingJob}
        company={companies.find((c) => c.id === applyingJob?.companyId)}
        onClose={() => setApplyingJob(null)}
      />
    </div>
  );
};
