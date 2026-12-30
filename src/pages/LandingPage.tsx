import React, { useMemo, useState } from 'react';
import { ArrowRight, Building2, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND } from '../config/brand';
import { JobListing } from '../types/database';
import { JobCard } from '../components/JobCard';
import { ResilientImage } from '../components/ResilientImage';
import { ApplyModal } from '../components/ApplyModal';

const HERO_IMAGE = '/src/assets/images/hero_kampala_workspace_1796396840076.jpg';
const SEEKER_IMAGE = '/src/assets/images/landing_seeker_kampala_1798657012413.jpg';
const EMPLOYER_IMAGE = '/src/assets/images/career_article_interview_1796396840259.jpg';

const SEEKER_STEPS = [
  {
    number: '01',
    title: 'Create your profile once',
    description:
      'Add your work history, education, and upload your CV so employers receive a complete application every time.',
  },
  {
    number: '02',
    title: 'Filter verified vacancies',
    description:
      'Search roles by city, sector, contract type, and UGX salary range. Every hiring organization is reviewed before listings go live.',
  },
  {
    number: '03',
    title: 'Apply and track progress',
    description:
      'Submit applications in one click, save openings for later, and follow Pending, Shortlisted, and Interview updates in real time.',
  },
];

const EMPLOYER_STEPS = [
  {
    number: '01',
    title: 'Register your organization',
    description:
      'Set up your company profile with location, sector, and verification details so candidates know they are applying to a genuine employer.',
  },
  {
    number: '02',
    title: 'Publish clear role details',
    description:
      'Post full-time, contract, remote, or internship roles with transparent requirements, deadlines, and UGX pay ranges.',
  },
  {
    number: '03',
    title: 'Review CVs and shortlist',
    description:
      'Download candidate resumes, review qualifications in one workspace, update application stages, and message your support team anytime.',
  },
];

export const LandingPage: React.FC = () => {
  const {
    jobs,
    companies,
    sectors,
    dataLoading,
    navigate,
    setIntendedAuthRole,
  } = useApp();

  const [workflowRole, setWorkflowRole] = useState<'seeker' | 'employer'>('seeker');
  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);

  const approvedJobs = useMemo(
    () =>
      jobs
        .filter((j) => j.approvalStatus === 'approved')
        .sort((a, b) => Number(b.featured) - Number(a.featured)),
    [jobs]
  );

  const verifiedCompanyCount = useMemo(
    () => companies.filter((c) => c.verificationStatus === 'verified').length,
    [companies]
  );

  const activeSectorCount = useMemo(
    () => sectors.filter((s) => s.isActive).length,
    [sectors]
  );

  const previewJobs = approvedJobs.slice(0, 3);
  const steps = workflowRole === 'seeker' ? SEEKER_STEPS : EMPLOYER_STEPS;

  const handleRoleSignIn = (role: 'job_seeker' | 'employer') => {
    setIntendedAuthRole(role);
    navigate(`/login?role=${role}`);
  };

  const scrollToGetStarted = () => {
    const el = document.getElementById('get-started');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      {/* 1. Hero — Clear Value Proposition + Kampala Editorial Photo */}
      <section
        aria-labelledby="landing-hero-heading"
        className="bg-[#00182D] text-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-10 lg:pt-14 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 min-w-0 flex flex-col justify-center">
              <p className="text-xs sm:text-sm font-semibold text-[#00E879] tracking-wide mb-3">
                {BRAND.name} · {BRAND.shortDescriptor}
              </p>

              <h1
                id="landing-hero-heading"
                className="font-display font-extrabold text-white tracking-[-0.025em] leading-[1.12]"
                style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
              >
                Verified jobs and talent across Uganda, in one place.
              </h1>

              <p className="mt-4 text-[15px] sm:text-base leading-[1.65] font-medium text-slate-200 max-w-xl">
                {BRAND.identity} Search roles with clear UGX pay, apply with your CV, and manage
                every stage of hiring from one dashboard.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/jobs')}
                  className="px-6 py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 min-h-[46px]"
                >
                  <span>Browse Open Jobs</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={scrollToGetStarted}
                  className="px-6 py-3 rounded-lg border border-white/25 hover:border-[#00E879] text-white type-btn inline-flex items-center justify-center transition-colors whitespace-nowrap shrink-0 min-h-[46px]"
                >
                  Sign In or Register
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#032542] aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[340px]">
                <ResilientImage
                  src={HERO_IMAGE}
                  alt="Ugandan professionals collaborating at a modern office desk overlooking green Kampala hills"
                  className="w-full h-full object-cover"
                  fallbackTitle={`${BRAND.name} · Kampala`}
                />
              </div>
            </div>
          </div>

          {/* Live Platform Summary Strip (full-width below hero split) */}
          <div className="mt-10 pt-6 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                {dataLoading && approvedJobs.length === 0 ? '—' : approvedJobs.length}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Active verified vacancies
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                {dataLoading && verifiedCompanyCount === 0
                  ? '—'
                  : verifiedCompanyCount > 0
                    ? verifiedCompanyCount
                    : companies.length}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                {verifiedCompanyCount > 0 ? 'Verified employers' : 'Registered employers'}
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                {activeSectorCount > 0 ? activeSectorCount : '—'}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Hiring sectors covered
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                6 Cities
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Kampala, Entebbe, Jinja, Mbarara, Gulu &amp; Mbale
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. What JobConnect256 Does — Asymmetric Bento Grid */}
      <section
        aria-labelledby="capabilities-heading"
        className="bg-[#F3F6F8] py-12 lg:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8 lg:mb-10">
            <h2
              id="capabilities-heading"
              className="font-display font-extrabold text-[#00182D] tracking-[-0.02em] leading-[1.2]"
              style={{ fontSize: 'clamp(1.5rem, 2.4vw, 2.125rem)', textWrap: 'balance' }}
            >
              What you can do on {BRAND.name}
            </h2>
            <p className="mt-2.5 text-[15px] sm:text-base text-slate-600 leading-relaxed">
              Built for Uganda&apos;s job market with dedicated workspaces for candidates,
              employers, and recruitment teams.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* 01. Marquee — For Job Seekers */}
            <article className="lg:col-span-7 min-w-0 bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col">
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#EAF0F4]">
                <ResilientImage
                  src={SEEKER_IMAGE}
                  alt="Young Ugandan job seeker reviewing vacancies on a laptop beside a sunlit Kampala window"
                  className="w-full h-full object-cover object-top"
                  fallbackTitle="Job Seeker Workspace"
                />
              </div>
              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs font-semibold text-[#047857]">
                    01. Job Seeker Workspace
                  </p>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#00182D] mt-1.5 tracking-[-0.015em]">
                    Find verified work and track every application
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-xl">
                    Filter openings by location, industry sector, contract type, and monthly UGX
                    salary. Save promising roles, apply with a single CV profile, and get notified
                    whenever an employer shortlists you.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/jobs')}
                  className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Browse open vacancies</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>

            {/* 02. Verified Employers */}
            <article className="lg:col-span-5 min-w-0 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold text-[#047857]">
                  02. Employer Verification
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#00182D] mt-1.5 tracking-[-0.015em]">
                  Real organizations, zero placement fees
                </h3>
                <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                  Every listing goes through moderation before appearing publicly. Candidates can
                  inspect company profiles, office locations, and verification status before
                  sharing their CV. Employers are strictly prohibited from charging application
                  fees.
                </p>

                <dl className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-sm">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-slate-500">Review policy</dt>
                    <dd className="font-semibold text-[#00182D] text-right">
                      Admin-checked listings
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-slate-500">Candidate fees</dt>
                    <dd className="font-semibold text-[#00182D] text-right">
                      Free to search &amp; apply
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-slate-500">Support desk</dt>
                    <dd className="font-semibold text-[#00182D] text-right">
                      Direct in-app replies
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => navigate('/companies')}
                className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore hiring companies</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </article>

            {/* 03. Career Advice & Support */}
            <article className="lg:col-span-5 min-w-0 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold text-[#047857]">
                  03. Career Guidance &amp; Support
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#00182D] mt-1.5 tracking-[-0.015em]">
                  Practical guides tailored for Uganda
                </h3>
                <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                  Read step-by-step articles on writing concise CVs, preparing for competency
                  interviews, and understanding local salary expectations across sectors. Need
                  account help? Send a message straight to our Kampala support team and track the
                  reply inside your dashboard.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/career-advice')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Read career advice</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00182D] hover:text-[#047857] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Contact support</span>
                </button>
              </div>
            </article>

            {/* 04. Marquee — For Employers */}
            <article className="lg:col-span-7 min-w-0 bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col">
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#EAF0F4]">
                <ResilientImage
                  src={EMPLOYER_IMAGE}
                  alt="Hiring manager interviewing a Ugandan candidate in a bright modern office"
                  className="w-full h-full object-cover object-top"
                  fallbackTitle="Employer Workspace"
                />
              </div>
              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs font-semibold text-[#047857]">
                    04. Employer Workspace
                  </p>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#00182D] mt-1.5 tracking-[-0.015em]">
                    Post vacancies and hire vetted Ugandan talent
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-xl">
                    Publish approved openings in Kampala and regional hubs, download applicant CVs,
                    and move candidates through Pending, Shortlisted, and Interview stages without
                    losing track of email threads.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/register/employer')}
                  className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Post a job as an employer</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 3. How It Works — Interactive Role Switcher */}
      <section
        aria-labelledby="how-it-works-heading"
        className="bg-white py-12 lg:py-16 border-y border-slate-200/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-xl">
              <h2
                id="how-it-works-heading"
                className="font-display font-extrabold text-[#00182D] tracking-[-0.02em] leading-[1.2]"
                style={{ fontSize: 'clamp(1.5rem, 2.4vw, 2.125rem)', textWrap: 'balance' }}
              >
                How it works
              </h2>
              <p className="mt-2 text-sm sm:text-[15px] text-slate-600">
                Switch between views to see the exact steps for candidates and hiring teams.
              </p>
            </div>

            <div
              className="inline-flex items-center gap-1 p-1 bg-[#F3F6F8] rounded-lg self-start sm:self-auto"
              role="group"
              aria-label="Workflow steps by account type"
            >
              <button
                type="button"
                aria-pressed={workflowRole === 'seeker'}
                onClick={() => setWorkflowRole('seeker')}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                  workflowRole === 'seeker'
                    ? 'bg-white text-[#00182D] shadow-xs'
                    : 'text-slate-600 hover:text-[#00182D]'
                }`}
              >
                Job Seekers
              </button>
              <button
                type="button"
                aria-pressed={workflowRole === 'employer'}
                onClick={() => setWorkflowRole('employer')}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                  workflowRole === 'employer'
                    ? 'bg-white text-[#00182D] shadow-xs'
                    : 'text-slate-600 hover:text-[#00182D]'
                }`}
              >
                Employers
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
            {steps.map((step) => (
              <div
                key={`${workflowRole}-${step.number}`}
                className="pt-5 border-t border-slate-200/90"
              >
                <p className="text-xs font-bold text-[#047857] tabular-nums">
                  Step {step.number}
                </p>
                <h3 className="text-lg font-extrabold text-[#00182D] mt-2 tracking-[-0.01em]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Live Openings Preview */}
      <section
        aria-labelledby="live-openings-heading"
        className="bg-[#F3F6F8] py-12 lg:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <h2
                id="live-openings-heading"
                className="font-display font-extrabold text-[#00182D] tracking-[-0.02em] leading-[1.2]"
                style={{ fontSize: 'clamp(1.4rem, 2.2vw, 1.875rem)', textWrap: 'balance' }}
              >
                Recent openings on the platform
              </h2>
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600">
                A live sample of approved roles hiring across Uganda right now.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>Explore full job board</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {dataLoading && previewJobs.length === 0 ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="Loading recent vacancies"
              className="grid grid-cols-1 md:grid-cols-3 gap-5"
            >
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-[24px] border border-slate-200/75 p-6 animate-pulse space-y-4"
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
                  </div>
                </div>
              ))}
            </div>
          ) : previewJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {previewJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  company={companies.find((c) => c.id === job.companyId)}
                  onApplyClick={(target) => setApplyingJob(target)}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#00182D]">
                  New verified openings are posted daily
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Open the full job board to browse all sectors or publish a vacancy as an employer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="px-5 py-2.5 rounded-lg bg-[#00182D] hover:bg-[#032542] text-white type-btn whitespace-nowrap shrink-0"
              >
                Open Job Board
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 5. Choose Your Account Type — Preserves Direct Role Sign-In */}
      <section
        id="get-started"
        aria-labelledby="get-started-heading"
        className="bg-[#EAF0F4] py-12 lg:py-16 border-t border-slate-200/80"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2
              id="get-started-heading"
              className="font-display font-extrabold text-[#00182D] tracking-[-0.02em] leading-[1.2]"
              style={{ fontSize: 'clamp(1.5rem, 2.4vw, 2.125rem)', textWrap: 'balance' }}
            >
              Ready to get started?
            </h2>
            <p className="mt-2 text-sm sm:text-[15px] text-slate-600">
              Select your account type to go straight to your sign-in page.
            </p>
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
            role="group"
            aria-label="Choose account type"
          >
            <button
              type="button"
              onClick={() => handleRoleSignIn('job_seeker')}
              className="group text-left bg-[#E8FBF2] rounded-xl p-5 sm:p-6 transition-all duration-150 border border-[#047857]/25 hover:border-[#047857] shadow-xs"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-white text-[#047857] flex items-center justify-center">
                  <UserCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[#047857] transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
              <p className="type-eyebrow text-[#047857] mt-4">Job Seeker</p>
              <h3 className="font-display text-lg font-bold text-[#00182D] mt-1 tracking-[-0.01em]">
                Find verified work
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-700 truncate">
                Apply in one click to verified Ugandan employers.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleRoleSignIn('employer')}
              className="group text-left bg-[#00182D] text-white rounded-xl p-5 sm:p-6 transition-all duration-150 border border-[#032542] hover:border-[#00E879] shadow-xs"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#032542] text-[#00E879] flex items-center justify-center">
                  <Building2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[#00E879] transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
              <p className="type-eyebrow text-[#00E879] mt-4">Employer</p>
              <h3 className="font-display text-lg font-bold text-white mt-1 tracking-[-0.01em]">
                Hire top Ugandan talent
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-200 truncate">
                Publish vacancies and shortlist candidates with ease.
              </p>
            </button>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600">
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="font-semibold text-[#00182D] hover:text-[#047857] underline underline-offset-2 whitespace-nowrap"
            >
              Explore full platform
            </button>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="hover:text-[#00182D] transition-colors whitespace-nowrap"
            >
              Learn more about us
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="hover:text-[#00182D] transition-colors whitespace-nowrap"
            >
              Contact support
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
