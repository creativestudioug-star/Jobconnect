import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  ChevronRight,
  MapPin,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CAREER_BANNER_IMAGE_URL,
  HERO_IMAGE_URL,
  JOB_CATEGORIES,
  POPULAR_SEARCHES,
  UGANDA_LOCATIONS,
} from '../data/constants';
import { useApp } from '../context/AppContext';
import { JobListing } from '../types/database';
import { JobCard } from '../components/JobCard';
import { ResilientImage } from '../components/ResilientImage';
import { ApplyModal } from '../components/ApplyModal';
import { AdSlot } from '../components/AdSlot';

export const HomePage: React.FC = () => {
  const { jobs, companies, dataLoading, dataError, navigate, setSearchIntent } = useApp();

  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('All Locations');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedType, setSelectedType] = useState<string>('All');
  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);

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

  const displayedJobs = useMemo(() => {
    return approvedJobs
      .filter((job) => {
        if (selectedCategory !== 'All' && job.category !== selectedCategory) return false;
        if (selectedType !== 'All' && job.employmentType !== selectedType) return false;
        return true;
      })
      .sort((a, b) => Number(b.featured) - Number(a.featured))
      .slice(0, 6);
  }, [approvedJobs, selectedCategory, selectedType]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchIntent({
      keyword: keyword.trim(),
      location: location === 'All Locations' ? '' : location,
    });
    navigate('/jobs');
  };

  const handlePopularClick = (term: string) => {
    setSearchIntent({ keyword: term, location: '' });
    navigate('/jobs');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-[#102A43] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Copy & Search */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#08A66A] tracking-wide mb-3">
                Find. Apply. Grow. · Uganda’s Recruitment Network
              </p>

              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.12] max-w-2xl"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)', textWrap: 'balance' }}
              >
                Find Your Dream Job, Build a Better Future
              </h1>

              <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Explore verified vacancies from leading banks, telecoms, fintech startups, and
                development organizations across Kampala and regional hubs.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="mt-7 bg-white rounded-xl p-2 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="flex items-center gap-2.5 px-3 py-2 flex-1 min-w-0">
                  <Search className="w-5 h-5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Job title, skills, or company (e.g. SafeBoda)"
                    aria-label="Job title, skills, or company"
                    className="w-full text-sm text-[#102A43] placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                </div>

                <div className="hidden sm:block w-px h-7 bg-slate-200" aria-hidden="true" />

                <div className="flex items-center gap-2 px-3 py-2 sm:w-48">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    aria-label="Select location in Uganda"
                    className="w-full text-sm text-[#102A43] bg-transparent focus:outline-none cursor-pointer"
                  >
                    {UGANDA_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Search Jobs
                </button>
              </form>

              {/* Popular Job Searches */}
              <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-400 font-medium mr-1">Popular searches:</span>
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => handlePopularClick(term)}
                    className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-100 font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Visual */}
            <div className="lg:col-span-5 flex">
              <div className="relative w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl min-h-[260px] lg:min-h-[380px]">
                <ResilientImage
                  src={HERO_IMAGE_URL}
                  alt="Ugandan professionals collaborating in a modern Kampala office"
                  className="w-full h-full object-cover lg:h-full"
                  fallbackTitle="Kampala Corporate & Tech Talent"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F33]/80 via-[#0B1F33]/15 to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-xs font-medium text-[#08A66A]">Kampala · Entebbe · Jinja · Mbarara</p>
                  <p className="text-sm font-semibold mt-0.5">
                    Connecting vetted professionals with top Ugandan employers
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Bar */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 divide-y sm:divide-y-0 lg:divide-x divide-slate-200">
            <div className="pt-2 sm:pt-0">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#102A43] tabular-nums">
                {approvedJobs.length}
              </p>
              <p className="text-sm text-slate-600 mt-1">Active verified vacancies</p>
            </div>
            <div className="pt-2 sm:pt-0 lg:pl-8">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#102A43] tabular-nums">
                {companies.length}
              </p>
              <p className="text-sm text-slate-600 mt-1">Registered Ugandan employers</p>
            </div>
            <div className="pt-4 lg:pt-0 lg:pl-8">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#102A43] tabular-nums">
                {JOB_CATEGORIES.length}
              </p>
              <p className="text-sm text-slate-600 mt-1">Core hiring sectors</p>
            </div>
            <div className="pt-4 lg:pt-0 lg:pl-8">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#08A66A] tabular-nums">
                {companies.length > 0
                  ? `${Math.round(
                      (companies.filter((c) => c.verificationStatus === 'verified').length /
                        companies.length) *
                        100
                    )}%`
                  : '100%'}
              </p>
              <p className="text-sm text-slate-600 mt-1">Employer URSB verification rate</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Job Categories Sidebar + Featured Job Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <AdSlot placement="homepage_banner" className="mb-8" />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102A43] tracking-tight">
              Featured Opportunities
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Curated openings from vetted organizations hiring across Uganda right now.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#08A66A] hover:text-[#068957] whitespace-nowrap shrink-0"
          >
            <span>Browse all {approvedJobs.length} vacancies</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Job Categories Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-bold text-[#102A43] flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#08A66A]" />
                  Job Categories
                </h3>
                {selectedCategory !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('All')}
                    className="text-xs font-medium text-[#08A66A] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    selectedCategory === 'All'
                      ? 'bg-[#102A43] text-white font-semibold'
                      : 'text-slate-700 hover:bg-[#F4F7FA]'
                  }`}
                >
                  <span>All Categories</span>
                  <span className="font-mono text-xs tabular-nums opacity-80">
                    {approvedJobs.length}
                  </span>
                </button>

                {JOB_CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                        isActive
                          ? 'bg-[#102A43] text-white font-semibold'
                          : 'text-slate-700 hover:bg-[#F4F7FA]'
                      }`}
                    >
                      <span className="truncate pr-2">{category}</span>
                      <span className="font-mono text-xs tabular-nums opacity-80 shrink-0">
                        {categoryCounts[category] || 0}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  Employment Type
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {['All', 'Full-time', 'Remote', 'Contract', 'Internship'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSelectedType(type)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        selectedType === type
                          ? 'bg-[#EAF8F2] text-[#08A66A] border border-[#08A66A]/30 font-semibold'
                          : 'bg-[#F4F7FA] text-slate-600 hover:text-[#102A43]'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Employer / Seeker Entry Card */}
            <div className="bg-[#102A43] text-white rounded-xl p-5 space-y-3">
              <div className="w-9 h-9 rounded-lg bg-[#08A66A]/20 text-[#08A66A] flex items-center justify-center">
                <Briefcase className="w-4 h-4" />
              </div>
              <h3 className="font-display text-base font-bold">Hiring in Uganda?</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Post vacancies, shortlist vetted candidates, and download CVs from your Employer
                Dashboard.
              </p>
              <div className="pt-1 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/register/employer')}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-xs font-semibold transition-colors"
                >
                  Post a Job
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full py-2 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition-colors"
                >
                  Employer Sign In
                </button>
              </div>
            </div>

            <AdSlot placement="sidebar" />
          </aside>

          {/* Featured Job Listings */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            {dataLoading && jobs.length === 0 ? (
              <div className="space-y-4" aria-busy="true" aria-label="Loading vacancies">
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
              <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
                <p className="font-display text-lg font-bold text-[#102A43]">
                  Unable to Load Vacancies
                </p>
                <p className="text-sm text-red-600 mt-1">{dataError}</p>
              </div>
            ) : displayedJobs.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                <p className="font-display text-lg font-bold text-[#102A43]">
                  {approvedJobs.length === 0
                    ? 'No approved vacancies published yet'
                    : 'No vacancies match this filter'}
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  {approvedJobs.length === 0
                    ? 'Employers can register and publish openings directly to this directory.'
                    : 'Try clearing your category or employment type selection to view all openings.'}
                </p>
                {(selectedCategory !== 'All' || selectedType !== 'All') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSelectedType('All');
                    }}
                    className="mt-4 px-4 py-2 rounded-lg bg-[#102A43] text-white text-sm font-semibold"
                  >
                    Show All Featured Jobs
                  </button>
                )}
              </div>
            ) : (
              displayedJobs.map((job, idx) => (
                <React.Fragment key={job.id}>
                  <JobCard
                    job={job}
                    company={companies.find((c) => c.id === job.companyId)}
                    onApplyClick={(target) => setApplyingJob(target)}
                  />
                  {(idx === 1 || (displayedJobs.length === 1 && idx === 0)) && (
                    <AdSlot placement="in_feed" />
                  )}
                </React.Fragment>
              ))
            )}

            <div className="pt-2 flex justify-center sm:justify-end">
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 bg-white hover:border-[#102A43] text-sm font-semibold text-[#102A43] transition-colors"
              >
                <span>View All Vacancies</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Career Promotion Panel */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#08A66A] uppercase tracking-wider">
                Accelerate Your Career
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold text-[#102A43] mt-2 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Upload your CV once and let top Ugandan recruiters find you
              </h2>
              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                Build a verified candidate profile, receive tailored job alerts in Kampala or
                upcountry hubs, and track every application from submission to interview.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/register/seeker')}
                  className="px-6 py-3 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Create Seeker Profile
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/career-advice')}
                  className="px-6 py-3 rounded-lg border border-slate-300 hover:border-[#102A43] text-[#102A43] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Read Career Advice
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[240px] lg:min-h-[340px]">
              <ResilientImage
                src={CAREER_BANNER_IMAGE_URL}
                alt="Ugandan professional reviewing career growth opportunities"
                className="w-full h-full object-cover lg:h-full"
                fallbackTitle="Career Growth with JobConnect"
              />
            </div>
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
