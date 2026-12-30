import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CAREER_ARTICLES,
  CAREER_BANNER_IMAGE_URL,
  POPULAR_SEARCHES,
  UGANDA_LOCATIONS,
} from '../data/constants';
import { useApp } from '../context/AppContext';
import { JobListing } from '../types/database';
import { JobCard } from '../components/JobCard';
import { ResilientImage } from '../components/ResilientImage';
import { ApplyModal } from '../components/ApplyModal';
import { JobCategoryDropdown } from '../components/JobCategoryDropdown';
import { ManagedBannerAd, useEligibleBannerAds } from '../components/BannerAdSlot';
import { BRAND } from '../config/brand';

function useIsLargeDesktop(): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1280px)');
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return matches;
}

export const HomePage: React.FC = () => {
  const {
    jobs,
    companies,
    sectors,
    sectorJobCounts,
    resolveSectorForJob,
    dataLoading,
    dataError,
    navigate,
    setSearchIntent,
  } = useApp();

  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('All Locations');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<string>('All');
  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);

  const [visibleCount, setVisibleCount] = useState(12);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [adRotationOffset, setAdRotationOffset] = useState(0);

  const isLargeDesktop = useIsLargeDesktop();
  const { ads: bannerAds, device: adDevice, currentPath: adCurrentPath } = useEligibleBannerAds();

  const hasBannerAds = bannerAds.length > 0;
  const showSideRails = isLargeDesktop && hasBannerAds;

  const leftRailAd = hasBannerAds
    ? bannerAds[adRotationOffset % bannerAds.length]
    : null;
  const rightRailAd = hasBannerAds
    ? bannerAds[(adRotationOffset + 1) % bannerAds.length]
    : null;
  const inlineBannerAd = hasBannerAds
    ? bannerAds[(adRotationOffset + 2) % bannerAds.length]
    : null;
  const mobileTopAd = leftRailAd;
  const mobileBottomAd = rightRailAd;

  const sectionInnerClass = showSideRails
    ? 'px-5 sm:px-6 lg:px-7'
    : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8';

  const handleAdvanceAd = () => {
    if (bannerAds.length > 1) {
      setAdRotationOffset((prev) => (prev + 1) % bannerAds.length);
    }
  };

  const activeSectors = useMemo(() => sectors.filter((s) => s.isActive), [sectors]);

  const approvedJobs = useMemo(
    () => jobs.filter((j) => j.approvalStatus === 'approved'),
    [jobs]
  );

  const matchingJobs = useMemo(() => {
    return approvedJobs
      .filter((job) => {
        if (selectedCategories.length > 0) {
          const resolved = resolveSectorForJob(job);
          const effectiveName = resolved?.name || job.category;
          if (!selectedCategories.includes(effectiveName)) return false;
        }
        if (selectedType !== 'All' && job.employmentType !== selectedType) return false;
        return true;
      })
      .sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [approvedJobs, resolveSectorForJob, selectedCategories, selectedType]);

  useEffect(() => {
    setVisibleCount(12);
  }, [selectedCategories, selectedType]);

  const displayedJobs = useMemo(
    () => matchingJobs.slice(0, visibleCount),
    [matchingJobs, visibleCount]
  );

  const hasMoreJobs = displayedJobs.length < matchingJobs.length;

  useEffect(() => {
    if (!hasMoreJobs) return;
    const sentinel = loadMoreRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => prev + 12);
        }
      },
      { rootMargin: '250px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreJobs, displayedJobs.length]);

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

  const handleSectorBrowse = (sectorName: string, sectorId?: string) => {
    setSearchIntent({ category: sectorName, sectorId });
    navigate('/jobs');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-[#00182D] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-12">
          <div className="max-w-4xl flex flex-col justify-center">
              <p className="type-eyebrow text-[#00E879] mb-3">
                {BRAND.tagline} · {BRAND.shortDescriptor}
              </p>

              <h1 className="type-display text-white max-w-xl">
                Find the Right Opportunity.
                <br />
                Build Your Future.
              </h1>

              <p className="mt-4 text-[15px] sm:text-base leading-[1.65] font-medium text-slate-200 max-w-[34rem]">
                Discover verified career opportunities from trusted employers across Uganda. Find
                roles that match your skills, experience and ambitions.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="mt-6 bg-white rounded-xl p-1.5 sm:p-2 border border-white/10 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2"
              >
                <div className="flex items-center gap-2.5 px-3 py-2 flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Job title, skills, or company"
                    aria-label="Job title, skills, or company"
                    className="w-full text-sm font-medium text-[#00182D] placeholder:text-slate-400 placeholder:font-medium focus:outline-none bg-transparent"
                  />
                </div>

                <div className="hidden sm:block w-px h-7 bg-slate-200 shrink-0" aria-hidden="true" />

                <div className="flex items-center gap-2 px-3 py-2 sm:w-48 border-t sm:border-t-0 border-slate-100">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    aria-label="Select location in Uganda"
                    className="w-full text-sm font-medium text-[#00182D] bg-transparent focus:outline-none cursor-pointer"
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
                  className="px-5 py-2.5 sm:py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  Search Jobs
                </button>
              </form>

              {/* Popular Job Searches */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-xs font-semibold text-slate-300 mr-1">
                  Popular searches:
                </span>
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => handlePopularClick(term)}
                    className="px-2.5 py-1 rounded border border-white/15 bg-[#032542]/70 hover:bg-[#032542] hover:border-white/30 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
        </div>
      </section>

      {/* Small-screen Top ("Up") Advertisement */}
      {!isLargeDesktop && mobileTopAd && (
        <section
          aria-label="Sponsored top advertisement"
          className="bg-[#F3F6F8] pt-5 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-7xl mx-auto">
            <ManagedBannerAd
              ad={mobileTopAd}
              device={adDevice}
              currentPath={adCurrentPath}
              variant="banner"
              autoPlayVideo={true}
              loopVideo={bannerAds.length <= 1}
              onVideoEnded={handleAdvanceAd}
            />
          </div>
        </section>
      )}

      {/* Main Content Area — Flanked by Sticky Side-Rail Ads on Large Screens */}
      <div className={showSideRails ? 'bg-[#F3F6F8] py-4' : ''}>
        <div
          className={
            showSideRails
              ? 'max-w-[1720px] mx-auto px-4 2xl:px-6 grid grid-cols-[176px_minmax(0,1fr)_176px] 2xl:grid-cols-[208px_minmax(0,1fr)_208px] gap-4 2xl:gap-6 items-start'
              : ''
          }
        >
          {showSideRails && leftRailAd && (
            <aside
              aria-label="Sponsored left sidebar advertisement"
              className="sticky top-20 pt-3 min-w-0"
            >
              <ManagedBannerAd
                ad={leftRailAd}
                device={adDevice}
                currentPath={adCurrentPath}
                variant="rail"
                autoPlayVideo={false}
                loopVideo={bannerAds.length <= 1}
                onVideoEnded={handleAdvanceAd}
              />
            </aside>
          )}

          <div
            className={
              showSideRails
                ? 'min-w-0 rounded-2xl overflow-x-clip border border-slate-200/70 shadow-xs'
                : ''
            }
          >
            {/* Featured Opportunities: Sidebar + Job Listings Grid */}
            <section className="bg-[#F3F6F8] py-8 lg:py-11">
              <div className={sectionInnerClass}>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                  <div>
                    <h2 className="type-section-title text-[#00182D]">
                      Featured Opportunities
                    </h2>
              <p className="type-support text-slate-600 mt-1">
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
            <aside
              className={`${
                showSideRails ? 'lg:col-span-4 2xl:col-span-3' : 'lg:col-span-4 xl:col-span-3'
              } min-w-0 space-y-5 lg:sticky lg:top-20`}
            >
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="type-card-title text-[#00182D] flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#047857]" />
                    Job Categories
                  </h3>
                  {selectedCategories.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategories([])}
                      className="text-xs font-semibold text-[#047857] hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <JobCategoryDropdown
                  options={activeSectors.map((s) => s.name)}
                  selected={selectedCategories}
                  onChange={setSelectedCategories}
                  counts={sectorJobCounts}
                  placeholderEmpty="Select sectors"
                  placeholderMore="Select more sectors"
                  searchPlaceholder="Search all sectors..."
                  ariaLabel="Filter featured vacancies by employment sector"
                />

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <h4 className="type-label text-slate-500 mb-2.5">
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
                <h3 className="type-card-title text-white">Hiring in Uganda?</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Post vacancies, shortlist vetted candidates, and download CVs from your Employer
                  Dashboard.
                </p>
                <div className="pt-1 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/register/employer')}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-xs font-semibold transition-colors"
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
            <div
              className={`@container ${
                showSideRails ? 'lg:col-span-8 2xl:col-span-9' : 'lg:col-span-8 xl:col-span-9'
              } min-w-0 space-y-5`}
            >
              {isLargeDesktop && inlineBannerAd && (
                <ManagedBannerAd
                  ad={inlineBannerAd}
                  device={adDevice}
                  currentPath={adCurrentPath}
                  variant="banner"
                  autoPlayVideo={true}
                  loopVideo={bannerAds.length <= 1}
                  onVideoEnded={handleAdvanceAd}
                />
              )}
              {dataLoading && jobs.length === 0 ? (
                <div
                  role="status"
                  className="grid grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-3 gap-5"
                  aria-busy="true"
                  aria-label="Loading vacancies"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="bg-white rounded-[24px] border border-slate-200/75 p-5 sm:p-6 animate-pulse space-y-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-slate-200 shrink-0" />
                        <div className="flex-1 space-y-2 pt-0.5">
                          <div className="h-4 w-3/4 bg-slate-200 rounded" />
                          <div className="h-3.5 w-28 bg-emerald-100 rounded" />
                        </div>
                      </div>
                      <div className="space-y-2.5 pt-1">
                        <div className="h-3.5 w-2/3 bg-slate-100 rounded" />
                        <div className="h-3.5 w-24 bg-slate-100 rounded" />
                        <div className="h-3.5 w-40 bg-slate-100 rounded" />
                      </div>
                      <div className="flex justify-end pt-2">
                        <div className="h-10 w-28 bg-slate-200 rounded-xl" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : dataError ? (
                <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
                  <p className="type-card-title text-lg text-[#00182D]">
                    Unable to Load Vacancies
                  </p>
                  <p className="text-sm text-red-600 mt-1">{dataError}</p>
                </div>
              ) : displayedJobs.length === 0 ? (
                <div className="space-y-4">
                  <div className="bg-white rounded-xl border border-slate-200/90 p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="type-card-title text-lg text-[#00182D]">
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
                    {selectedCategories.length > 0 || selectedType !== 'All' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategories([]);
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
                        className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn whitespace-nowrap shrink-0"
                      >
                        Create Job Alert
                      </button>
                    )}
                  </div>

                  {/* Compact Sector Discovery Grid when listings are sparse */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {activeSectors.slice(0, 4).map((sector) => (
                      <button
                        key={sector.id}
                        type="button"
                        onClick={() => handleSectorBrowse(sector.name, sector.id)}
                        className="bg-white rounded-xl border border-slate-200/90 hover:border-[#032542] p-4 text-left flex items-center justify-between gap-3 transition-colors group"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#00182D] group-hover:text-[#047857] transition-colors">
                            {sector.name}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {sectorJobCounts[sector.id] || 0} open roles
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#00182D]" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-3 gap-5">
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

              {hasMoreJobs && (
                <div
                  ref={loadMoreRef}
                  className="py-2 text-center text-xs font-medium text-slate-500"
                  aria-live="polite"
                >
                  Loading more vacancies...
                </div>
              )}

              <div className="bg-white rounded-xl border border-slate-200/90 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="type-support text-slate-600">
                  Showing{' '}
                  <span className="font-semibold text-[#00182D] tabular-nums">
                    {displayedJobs.length}
                  </span>{' '}
                  of{' '}
                  <span className="font-semibold text-[#00182D] tabular-nums">
                    {matchingJobs.length}
                  </span>{' '}
                  verified openings
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dark Navy Employer & Marketplace Banner */}
      <section className="bg-[#00182D] text-white py-9 lg:py-11">
        <div className={sectionInnerClass}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-6 min-w-0 space-y-3">
              <p className="type-eyebrow text-[#00E879]">
                For Employers & Recruitment Teams
              </p>
              <h2
                className="type-section-title text-white"
                style={{ textWrap: 'balance' }}
              >
                Hire vetted Ugandan professionals faster with structured screening
              </h2>
              <p className="type-body text-slate-300 max-w-xl">
                Publish roles across Kampala and regional towns, review complete candidate profiles
                and CVs, and manage interview stages in one centralized recruitment workspace.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/register/employer')}
                  className="px-6 py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn transition-colors whitespace-nowrap shrink-0 text-center"
                >
                  Post a Vacancy
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/companies')}
                  className="px-6 py-3 rounded-lg bg-[#032542] hover:bg-white/15 border border-white/15 text-white type-btn transition-colors whitespace-nowrap shrink-0 text-center"
                >
                  Explore Verified Companies
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0 grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Career Advice Cards */}
      <section className="bg-[#F3F6F8] py-8 lg:py-11">
        <div className={sectionInnerClass}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="type-section-title text-[#00182D]">
                Career Advice & Market Insights
              </h2>
              <p className="type-support text-slate-600 mt-1">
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
                    <h3 className="text-sm sm:text-base font-semibold text-[#00182D] mt-1.5 leading-snug line-clamp-2">
                      {article.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {article.excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-[#00182D]">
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
        <div className={sectionInnerClass}>
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 min-w-0 p-5 sm:p-9 lg:p-10 flex flex-col justify-center">
                <p className="type-eyebrow text-[#047857]">
                  Accelerate Your Career
                </p>
                <h2
                  className="type-section-title text-[#00182D] mt-2"
                  style={{ textWrap: 'balance' }}
                >
                  Upload your CV once and let top Ugandan recruiters find you
                </h2>
                <p className="mt-3 type-body text-slate-600">
                  Build a verified candidate profile, receive tailored job alerts in Kampala or
                  upcountry hubs, and track every application from submission to interview.
                </p>

                <ul className="mt-4 space-y-2 text-sm text-[#00182D]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                    <span>One-click applications to verified Ugandan employers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                    <span>Real-time application status & interview notifications</span>
                  </li>
                </ul>

                <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/register/seeker')}
                    className="px-6 py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn transition-colors whitespace-nowrap shrink-0 text-center"
                  >
                    Create Seeker Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/career-advice')}
                    className="px-6 py-3 rounded-lg border border-slate-300 hover:border-[#00182D] text-[#00182D] type-btn transition-colors whitespace-nowrap shrink-0 text-center"
                  >
                    Read Career Advice
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 min-w-0 min-h-[220px] sm:min-h-[240px] lg:min-h-[320px]">
                <ResilientImage
                  src={CAREER_BANNER_IMAGE_URL}
                  alt="Ugandan professional reviewing career growth opportunities"
                  className="w-full h-full object-cover lg:h-full"
                  fallbackTitle={`Career Growth with ${BRAND.name}`}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
          </div>

          {showSideRails && rightRailAd && (
            <aside
              aria-label="Sponsored right sidebar advertisement"
              className="sticky top-20 pt-3 min-w-0"
            >
              <ManagedBannerAd
                ad={rightRailAd}
                device={adDevice}
                currentPath={adCurrentPath}
                variant="rail"
                autoPlayVideo={false}
                loopVideo={bannerAds.length <= 1}
                onVideoEnded={handleAdvanceAd}
              />
            </aside>
          )}
        </div>
      </div>

      {/* Small-screen Bottom ("Below") Advertisement */}
      {!isLargeDesktop && mobileBottomAd && (
        <section
          aria-label="Sponsored bottom advertisement"
          className="bg-[#EAF0F4] pb-8 pt-2 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-7xl mx-auto">
            <ManagedBannerAd
              ad={mobileBottomAd}
              device={adDevice}
              currentPath={adCurrentPath}
              variant="banner"
              autoPlayVideo={false}
              loopVideo={bannerAds.length <= 1}
              onVideoEnded={handleAdvanceAd}
            />
          </div>
        </section>
      )}

      <ApplyModal
        job={applyingJob}
        company={companies.find((c) => c.id === applyingJob?.companyId)}
        onClose={() => setApplyingJob(null)}
      />
    </div>
  );
};
