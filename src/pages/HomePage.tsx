import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {
  CAREER_ARTICLES,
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
import { CompanyLogo } from '../components/BrandMark';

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
      .slice(0, 8);
  }, [approvedJobs, selectedCategory, selectedType]);

  const featuredCompanies = useMemo(() => {
    return [...companies]
      .sort(
        (a, b) =>
          Number(b.verificationStatus === 'verified') -
          Number(a.verificationStatus === 'verified')
      )
      .slice(0, 6);
  }, [companies]);

  const verificationRate = useMemo(() => {
    if (companies.length === 0) return '100%';
    const verified = companies.filter((c) => c.verificationStatus === 'verified').length;
    return `${Math.round((verified / companies.length) * 100)}%`;
  }, [companies]);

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

  const handleSectorBrowse = (cat: string) => {
    setSearchIntent({ category: cat });
    navigate('/jobs');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-[#00182D] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-11">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
            {/* Left Copy & Search */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs sm:text-sm font-semibold text-[#00E879] tracking-wide mb-2.5">
                Find. Apply. Grow. · Uganda’s Recruitment Network
              </p>

              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.12] max-w-2xl"
                style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.2rem)', textWrap: 'balance' }}
              >
                Find Your Dream Job, Build a Better Future
              </h1>

              <p className="mt-3.5 text-base text-slate-300 leading-relaxed max-w-xl">
                Explore verified vacancies from leading banks, telecoms, fintech startups, and
                development organizations across Kampala and regional hubs.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="mt-6 bg-white rounded-xl p-2 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="flex items-center gap-2.5 px-3 py-2 flex-1 min-w-0">
                  <Search className="w-5 h-5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Job title, skills, or company (e.g. SafeBoda)"
                    aria-label="Job title, skills, or company"
                    className="w-full text-sm text-[#00182D] placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                </div>

                <div className="hidden sm:block w-px h-7 bg-slate-200" aria-hidden="true" />

                <div className="flex items-center gap-2 px-3 py-2 sm:w-48">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    aria-label="Select location in Uganda"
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
                  type="submit"
                  className="px-6 py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  Search Jobs
                </button>
              </form>

              {/* Popular Job Searches */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-400 font-medium mr-1">Popular searches:</span>
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => handlePopularClick(term)}
                    className="px-3 py-1.5 rounded-md bg-[#032542] hover:bg-white/15 border border-white/10 text-slate-100 font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Visual */}
            <div className="lg:col-span-5 flex">
              <div className="relative w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl min-h-[240px] lg:min-h-[340px]">
                <ResilientImage
                  src={HERO_IMAGE_URL}
                  alt="Ugandan professionals collaborating in a modern Kampala office"
                  className="w-full h-full object-cover lg:h-full"
                  fallbackTitle="Kampala Corporate & Tech Talent"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#00182D]/85 via-[#00182D]/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-xs font-semibold text-[#00E879]">
                    Kampala · Entebbe · Jinja · Mbarara
                  </p>
                  <p className="text-sm font-semibold mt-0.5">
                    Connecting vetted professionals with top Ugandan employers
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Emerald-Highlighted Statistics Band */}
      <section className="bg-[#032542] text-white border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-8 divide-y sm:divide-y-0 lg:divide-x divide-white/10">
            <div className="pt-1 sm:pt-0">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#00E879] tabular-nums">
                {approvedJobs.length}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">Active verified vacancies</p>
            </div>
            <div className="pt-1 sm:pt-0 lg:pl-8">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#00E879] tabular-nums">
                {companies.length}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Registered Ugandan employers
              </p>
            </div>
            <div className="pt-3 lg:pt-0 lg:pl-8">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#00E879] tabular-nums">
                {JOB_CATEGORIES.length}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">Core hiring sectors</p>
            </div>
            <div className="pt-3 lg:pt-0 lg:pl-8">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#00E879] tabular-nums">
                {verificationRate}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Employer URSB verification rate
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Opportunities: Sidebar + 2-Column Grid */}
      <section className="bg-[#F3F6F8] py-8 lg:py-11">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#00182D] tracking-tight">
                Featured Opportunities
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Curated openings from vetted organizations hiring across Uganda right now.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Browse all {approvedJobs.length} vacancies</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Job Categories Sidebar */}
            <aside className="lg:col-span-4 xl:col-span-3 space-y-5 lg:sticky lg:top-20">
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
                <div className="flex items-center justify-between mb-3.5">
                  <h3 className="font-display text-base font-bold text-[#00182D] flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#047857]" />
                    Job Categories
                  </h3>
                  {selectedCategory !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('All')}
                      className="text-xs font-semibold text-[#047857] hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('All')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                      selectedCategory === 'All'
                        ? 'bg-[#00182D] text-white font-semibold'
                        : 'text-slate-700 hover:bg-[#EAF0F4]'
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
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                          isActive
                            ? 'bg-[#00182D] text-white font-semibold'
                            : 'text-slate-700 hover:bg-[#EAF0F4]'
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

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                    Employment Type
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', 'Full-time', 'Remote', 'Contract', 'Internship'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedType(type)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          selectedType === type
                            ? 'bg-[#032542] text-[#00E879]'
                            : 'bg-[#F3F6F8] text-slate-700 hover:bg-[#EAF0F4] hover:text-[#00182D]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Compact Employer Card */}
              <div className="bg-[#00182D] text-white rounded-xl p-5 space-y-3 border border-[#032542]">
                <div className="w-9 h-9 rounded-lg bg-[#032542] text-[#00E879] flex items-center justify-center">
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
                    className="w-full py-2.5 px-4 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-xs font-bold transition-colors"
                  >
                    Post a Job
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="w-full py-2 px-4 rounded-lg bg-[#032542] hover:bg-white/15 text-white text-xs font-medium transition-colors"
                  >
                    Employer Sign In
                  </button>
                </div>
              </div>
            </aside>

            {/* Featured Job Listings Grid */}
            <div className="lg:col-span-8 xl:col-span-9 space-y-5">
              {dataLoading && jobs.length === 0 ? (
                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                  aria-busy="true"
                  aria-label="Loading vacancies"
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
                  <p className="font-display text-lg font-bold text-[#00182D]">
                    Unable to Load Vacancies
                  </p>
                  <p className="text-sm text-red-600 mt-1">{dataError}</p>
                </div>
              ) : displayedJobs.length === 0 ? (
                <div className="space-y-4">
                  <div className="bg-white rounded-xl border border-slate-200/90 p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-display text-lg font-bold text-[#00182D]">
                        {approvedJobs.length === 0
                          ? 'New verified roles are published daily'
                          : 'No featured vacancies match this filter'}
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        {approvedJobs.length === 0
                          ? 'Create a candidate alert or explore hiring sectors while employers post today’s openings.'
                          : 'Clear your category or employment type selection to view all active openings.'}
                      </p>
                    </div>
                    {selectedCategory !== 'All' || selectedType !== 'All' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('All');
                          setSelectedType('All');
                        }}
                        className="px-5 py-2.5 rounded-lg bg-[#00182D] hover:bg-[#032542] text-white text-sm font-semibold whitespace-nowrap shrink-0"
                      >
                        Show All Featured Jobs
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate('/register/seeker')}
                        className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold whitespace-nowrap shrink-0"
                      >
                        Create Job Alert
                      </button>
                    )}
                  </div>

                  {/* Compact Sector Discovery Grid when listings are sparse */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {JOB_CATEGORIES.slice(0, 4).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleSectorBrowse(cat)}
                        className="bg-white rounded-xl border border-slate-200/90 hover:border-[#032542] p-4 text-left flex items-center justify-between gap-3 transition-colors group"
                      >
                        <div>
                          <p className="font-display text-sm font-bold text-[#00182D] group-hover:text-[#047857] transition-colors">
                            {cat}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {categoryCounts[cat] || 0} open roles
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#00182D]" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayedJobs.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      company={companies.find((c) => c.id === job.companyId)}
                      onApplyClick={(target) => setApplyingJob(target)}
                    />
                  ))}
                </div>
              )}

              <div className="bg-white rounded-xl border border-slate-200/90 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-slate-600">
                  Showing{' '}
                  <span className="font-mono font-bold text-[#00182D] tabular-nums">
                    {displayedJobs.length}
                  </span>{' '}
                  featured roles out of{' '}
                  <span className="font-mono font-bold text-[#00182D] tabular-nums">
                    {approvedJobs.length}
                  </span>{' '}
                  verified openings
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/jobs')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#00182D] hover:bg-[#032542] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>View All Vacancies</span>
                  <ChevronRight className="w-4 h-4 text-[#00E879]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Companies & Top Hiring Sectors */}
      <section className="bg-[#EAF0F4] py-8 lg:py-11 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#00182D] tracking-tight">
                Popular Employers & Hiring Sectors
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Explore URSB-checked organizations and high-demand industries across Uganda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/companies')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Browse all {companies.length} companies</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {featuredCompanies.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {featuredCompanies.map((company) => {
                const openCount = approvedJobs.filter((j) => j.companyId === company.id).length;
                return (
                  <article
                    key={company.id}
                    onClick={() => navigate(`/companies/${company.id}`)}
                    className="bg-white rounded-xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all p-5 cursor-pointer flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <CompanyLogo
                        logoKey={company.logoKey}
                        logoUrl={company.logoUrl}
                        name={company.name}
                        brandColor={company.brandColor}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-display text-base font-bold text-[#00182D] truncate">
                            {company.name}
                          </h3>
                          {company.verificationStatus === 'verified' && (
                            <ShieldCheck
                              className="w-4 h-4 text-[#047857] shrink-0"
                              aria-label="Verified employer"
                            />
                          )}
                        </div>
                        <p className="text-xs font-medium text-slate-600 truncate mt-0.5">
                          {company.industry}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {company.location}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            {company.size}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                      <span className="text-[#047857] tabular-nums">
                        {openCount} open {openCount === 1 ? 'role' : 'roles'}
                      </span>
                      <span className="text-[#00182D] inline-flex items-center gap-1">
                        View profile <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200/90 p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#00182D] text-[#00E879] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#00182D]">
                    Employer Directory Ready for Registration
                  </h3>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Organizations across Uganda can register their company profile for URSB
                    verification and immediate job publishing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/register/employer')}
                className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold whitespace-nowrap shrink-0"
              >
                Register Employer
              </button>
            </div>
          )}

          {/* Sector Quick Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {JOB_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleSectorBrowse(cat)}
                className="bg-white rounded-xl border border-slate-200/80 hover:border-[#00182D] px-4 py-3.5 text-left transition-colors group flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#00182D] group-hover:text-[#047857] truncate">
                    {cat}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {categoryCounts[cat] || 0} {categoryCounts[cat] === 1 ? 'vacancy' : 'vacancies'}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#00182D] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Dark Navy Employer & Marketplace Banner */}
      <section className="bg-[#00182D] text-white py-9 lg:py-11">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-6 space-y-3">
              <p className="text-xs font-bold text-[#00E879] uppercase tracking-wider">
                For Employers & Recruitment Teams
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Hire vetted Ugandan professionals faster with structured screening
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                Publish roles across Kampala and regional towns, review complete candidate profiles
                and CVs, and manage interview stages in one centralized recruitment workspace.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/register/employer')}
                  className="px-6 py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  Post a Vacancy
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/companies')}
                  className="px-6 py-3 rounded-lg bg-[#032542] hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Verified Companies
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  title: 'URSB Checked',
                  detail: 'Verified employer badges build immediate candidate trust.',
                },
                {
                  title: 'Direct CV Access',
                  detail: 'Download applicant resumes and review education history.',
                },
                {
                  title: 'Fast Shortlisting',
                  detail: 'Track Pending, Shortlisted, and Interview stages live.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-[#032542] border border-white/10 rounded-xl p-4 space-y-1.5"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#00E879]" />
                  <h3 className="font-display text-sm font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Career Advice Cards */}
      <section className="bg-[#F3F6F8] py-8 lg:py-11">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#00182D] tracking-tight">
                Career Advice & Market Insights
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Practical CV, interview, and salary guidance tailored for Uganda’s job market.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/career-advice')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D] transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              <span>Read all guides</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CAREER_ARTICLES.map((article) => (
              <article
                key={article.id}
                onClick={() => navigate('/career-advice')}
                className="bg-white rounded-xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all overflow-hidden cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAF0F4]">
                    <ResilientImage
                      src={article.imageUrl}
                      alt={article.title}
                      className="w-full h-full object-cover"
                      fallbackTitle={article.category}
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#047857]">
                      <span>{article.category}</span>
                      <span className="text-slate-500 font-medium">{article.readTime}</span>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#00182D] mt-1.5 leading-snug line-clamp-2">
                      {article.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {article.excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#00182D]">
                  <span>{article.author}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#047857]" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Job-Seeker Promotional Section */}
      <section className="bg-[#EAF0F4] py-8 lg:py-11 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 p-7 sm:p-9 lg:p-10 flex flex-col justify-center">
                <p className="text-xs font-bold text-[#047857] uppercase tracking-wider">
                  Accelerate Your Career
                </p>
                <h2
                  className="font-display text-2xl sm:text-3xl font-bold text-[#00182D] mt-2 leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Upload your CV once and let top Ugandan recruiters find you
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  Build a verified candidate profile, receive tailored job alerts in Kampala or
                  upcountry hubs, and track every application from submission to interview.
                </p>

                <ul className="mt-4 space-y-2 text-sm text-[#00182D] font-medium">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                    <span>One-click applications to verified Ugandan employers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                    <span>Real-time application status & interview notifications</span>
                  </li>
                </ul>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/register/seeker')}
                    className="px-6 py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                  >
                    Create Seeker Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/career-advice')}
                    className="px-6 py-3 rounded-lg border border-slate-300 hover:border-[#00182D] text-[#00182D] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Read Career Advice
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 min-h-[240px] lg:min-h-[320px]">
                <ResilientImage
                  src={CAREER_BANNER_IMAGE_URL}
                  alt="Ugandan professional reviewing career growth opportunities"
                  className="w-full h-full object-cover lg:h-full"
                  fallbackTitle="Career Growth with JobConnect"
                />
              </div>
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
