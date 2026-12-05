import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { JOB_CATEGORIES, UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { EmploymentType, JobListing } from '../types/database';
import { JobCard } from '../components/JobCard';
import { ApplyModal } from '../components/ApplyModal';
import { AdSlot } from '../components/AdSlot';

const EMPLOYMENT_TYPES: Array<'All' | EmploymentType> = [
  'All',
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
  'Remote',
];

export const BrowseJobsPage: React.FC = () => {
  const { jobs, companies, dataLoading, dataError, searchIntent, setSearchIntent } = useApp();

  const [keyword, setKeyword] = useState(searchIntent.keyword || '');
  const [location, setLocation] = useState(searchIntent.location || 'All Locations');
  const [category, setCategory] = useState(searchIntent.category || 'All');
  const [employmentType, setEmploymentType] = useState<'All' | EmploymentType>('All');
  const [minSalary, setMinSalary] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'recent' | 'salary'>('recent');
  const [isFiltering, setIsFiltering] = useState(false);
  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);

  useEffect(() => {
    if (searchIntent.keyword || searchIntent.location || searchIntent.category) {
      if (searchIntent.keyword !== undefined) setKeyword(searchIntent.keyword);
      if (searchIntent.location) setLocation(searchIntent.location);
      if (searchIntent.category) setCategory(searchIntent.category);
      setSearchIntent({});
    }
  }, [searchIntent, setSearchIntent]);

  const triggerBriefLoad = () => {
    setIsFiltering(true);
    window.setTimeout(() => setIsFiltering(false), 180);
  };

  const approvedJobs = useMemo(
    () => jobs.filter((j) => j.approvalStatus === 'approved'),
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return approvedJobs
      .filter((job) => {
        const company = companies.find((c) => c.id === job.companyId);
        if (q) {
          const haystack = `${job.title} ${job.category} ${job.summary} ${company?.name || ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (location !== 'All Locations' && job.location !== location) return false;
        if (category !== 'All' && job.category !== category) return false;
        if (employmentType !== 'All' && job.employmentType !== employmentType) return false;
        if (minSalary > 0 && job.salaryMaxUgx < minSalary) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'salary') return b.salaryMaxUgx - a.salaryMaxUgx;
        return Number(b.featured) - Number(a.featured);
      });
  }, [approvedJobs, companies, keyword, location, category, employmentType, minSalary, sortBy]);

  const clearFilters = () => {
    setKeyword('');
    setLocation('All Locations');
    setCategory('All');
    setEmploymentType('All');
    setMinSalary(0);
    triggerBriefLoad();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header & Search */}
      <div className="bg-[#102A43] rounded-2xl p-6 sm:p-8 text-white mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Browse Verified Jobs in Uganda
        </h1>
        <p className="text-sm text-slate-300 mt-1">
          Filter live roles by location, sector, employment type, and monthly compensation in UGX.
        </p>

        <div className="mt-6 bg-white rounded-xl p-2 flex flex-col md:flex-row gap-2">
          <div className="flex items-center gap-2.5 px-3 py-2 flex-1">
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search job title, skill, or company name..."
              aria-label="Search jobs"
              className="w-full text-sm text-[#102A43] placeholder:text-slate-400 focus:outline-none"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                aria-label="Clear search text"
                className="text-slate-400 hover:text-[#102A43]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="hidden md:block w-px bg-slate-200 my-1" />

          <div className="flex items-center gap-2 px-3 py-2 md:w-56">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                triggerBriefLoad();
              }}
              aria-label="Location filter"
              className="w-full text-sm text-[#102A43] bg-transparent focus:outline-none"
            >
              {UGANDA_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Filters + Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Filter Panel */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-6">
            <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#102A43] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#08A66A]" />
              Refine Search
            </h2>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-[#08A66A] hover:underline"
            >
              Clear All
            </button>
          </div>

          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                triggerBriefLoad();
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-[#102A43] bg-white focus:border-[#08A66A] focus:outline-none"
            >
              <option value="All">All Categories</option>
              {JOB_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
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
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    employmentType === type
                      ? 'bg-[#EAF8F2] text-[#08A66A] font-semibold'
                      : 'text-slate-700 hover:bg-[#F4F7FA]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="filter-salary" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Minimum Monthly Salary
            </label>
            <select
              id="filter-salary"
              value={minSalary}
              onChange={(e) => {
                setMinSalary(Number(e.target.value));
                triggerBriefLoad();
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-[#102A43] bg-white focus:border-[#08A66A] focus:outline-none"
            >
              <option value={0}>Any salary</option>
              <option value={2000000}>UGX 2,000,000+</option>
              <option value={4000000}>UGX 4,000,000+</option>
              <option value={6000000}>UGX 6,000,000+</option>
              <option value={8000000}>UGX 8,000,000+</option>
            </select>
          </div>
          </div>

          <AdSlot placement="sidebar" />
        </aside>

        {/* Results */}
        <div className="lg:col-span-9 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 px-5 py-3.5">
            <p className="text-sm text-slate-600">
              Showing{' '}
              <span className="font-mono font-bold text-[#102A43] tabular-nums">
                {filteredJobs.length}
              </span>{' '}
              open {filteredJobs.length === 1 ? 'vacancy' : 'vacancies'}
            </p>
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="sort-jobs" className="text-slate-500">
                Sort by:
              </label>
              <select
                id="sort-jobs"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'recent' | 'salary')}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-[#102A43] bg-white focus:border-[#08A66A] focus:outline-none"
              >
                <option value="recent">Featured & Most Recent</option>
                <option value="salary">Highest Salary (UGX)</option>
              </select>
            </div>
          </div>

          <AdSlot placement="sponsored_job" />

          {isFiltering || (dataLoading && jobs.length === 0) ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading jobs">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse space-y-3"
                >
                  <div className="h-4 w-40 bg-slate-200 rounded" />
                  <div className="h-6 w-72 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : dataError ? (
            <div className="bg-white rounded-xl border border-red-200 p-10 text-center">
              <h3 className="font-display text-lg font-bold text-[#102A43]">
                Unable to load vacancies
              </h3>
              <p className="text-sm text-red-600 mt-1">{dataError}</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <h3 className="font-display text-xl font-bold text-[#102A43]">
                No matching vacancies found
              </h3>
              <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
                We couldn’t find openings matching all of your current criteria. Try broadening your
                location or resetting your salary filter.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            filteredJobs.map((job, idx) => (
              <React.Fragment key={job.id}>
                <JobCard
                  job={job}
                  company={companies.find((c) => c.id === job.companyId)}
                  onApplyClick={(target) => setApplyingJob(target)}
                />
                {(idx === 1 || (filteredJobs.length === 1 && idx === 0)) && (
                  <AdSlot placement="in_feed" />
                )}
              </React.Fragment>
            ))
          )}
        </div>
      </div>

      <ApplyModal
        job={applyingJob}
        company={companies.find((c) => c.id === applyingJob?.companyId)}
        onClose={() => setApplyingJob(null)}
      />
    </div>
  );
};
