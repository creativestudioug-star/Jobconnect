import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  FileText,
  ImagePlus,
  LayoutDashboard,
  PauseCircle,
  PlayCircle,
  PlusCircle,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { JOB_CATEGORIES, UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { EmploymentType, JobApplication, JobListing } from '../types/database';
import { DashboardNavItem, DashboardShell } from '../components/DashboardShell';
import { CompanyLogo } from '../components/BrandMark';
import { validateImageUploadFile } from '../services/fileValidation';

interface EmployerDashboardProps {
  initialTab?: string;
}

export const EmployerDashboard: React.FC<EmployerDashboardProps> = ({ initialTab = 'overview' }) => {
  const {
    activeCompany,
    jobs,
    applications,
    currentUser,
    dataLoading,
    saveCompanyProfile,
    uploadCompanyLogo,
    submitCompanyForVerification,
    postJob,
    updateJobStatus,
    updateApplicationStatus,
    downloadApplicantCv,
    pushToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const [applicantFilterJob, setApplicantFilterJob] = useState('all');
  const [applicantFilterStatus, setApplicantFilterStatus] = useState('all');
  const [selectedApplicant, setSelectedApplicant] = useState<JobApplication | null>(null);

  // Company profile form
  const [compName, setCompName] = useState('');
  const [compIndustry, setCompIndustry] = useState<string>(JOB_CATEGORIES[0]);
  const [compLocation, setCompLocation] = useState('Kampala');
  const [compSize, setCompSize] = useState('10–50 employees');
  const [compFoundedYear, setCompFoundedYear] = useState('2022');
  const [compWebsite, setCompWebsite] = useState('');
  const [compEmail, setCompEmail] = useState('');
  const [compPhone, setCompPhone] = useState('');
  const [compUrsb, setCompUrsb] = useState('');
  const [compSummary, setCompSummary] = useState('');
  const [compMission, setCompMission] = useState('');
  const [savingCompany, setSavingCompany] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [submittingVerify, setSubmittingVerify] = useState(false);

  useEffect(() => {
    if (activeCompany) {
      setCompName(activeCompany.name);
      setCompIndustry(activeCompany.industry);
      setCompLocation(activeCompany.location);
      setCompSize(activeCompany.size);
      setCompFoundedYear(String(activeCompany.foundedYear));
      setCompWebsite(activeCompany.website);
      setCompEmail(activeCompany.email);
      setCompPhone(activeCompany.phone);
      setCompUrsb(activeCompany.ursbNumber);
      setCompSummary(activeCompany.summary);
      setCompMission(activeCompany.mission);
    } else if (currentUser) {
      setCompEmail(currentUser.email);
      setCompPhone(currentUser.phone || '+256 ');
      setCompLocation(currentUser.location || 'Kampala');
    }
  }, [activeCompany, currentUser]);

  // Post a job form
  const [jobTitle, setJobTitle] = useState('');
  const [jobCategory, setJobCategory] = useState<string>(JOB_CATEGORIES[0]);
  const [jobLocation, setJobLocation] = useState('Kampala');
  const [jobType, setJobType] = useState<EmploymentType>('Full-time');
  const [jobExp, setJobExp] = useState('2–4 years');
  const [salaryMin, setSalaryMin] = useState('3500000');
  const [salaryMax, setSalaryMax] = useState('5500000');
  const [deadline, setDeadline] = useState('2027-01-30');
  const [jobSummary, setJobSummary] = useState('');
  const [jobResponsibilities, setJobResponsibilities] = useState('');
  const [jobRequirements, setJobRequirements] = useState('');
  const [jobBenefits, setJobBenefits] = useState(
    'Comprehensive medical insurance\nPerformance bonus\nHybrid flexibility'
  );
  const [postError, setPostError] = useState('');
  const [postingJob, setPostingJob] = useState(false);

  const companyJobs = useMemo(
    () => (activeCompany ? jobs.filter((j) => j.companyId === activeCompany.id) : []),
    [jobs, activeCompany]
  );

  const companyApplications = useMemo(() => {
    const jobIds = new Set(companyJobs.map((j) => j.id));
    return applications.filter((a) => jobIds.has(a.jobId));
  }, [applications, companyJobs]);

  const filteredApplications = useMemo(() => {
    return companyApplications.filter((a) => {
      if (applicantFilterJob !== 'all' && a.jobId !== applicantFilterJob) return false;
      if (applicantFilterStatus !== 'all' && a.status !== applicantFilterStatus) return false;
      return true;
    });
  }, [companyApplications, applicantFilterJob, applicantFilterStatus]);

  const stats = useMemo(() => {
    const active = companyJobs.filter((j) => j.approvalStatus === 'approved').length;
    const totalApps = companyApplications.length;
    const shortlisted = companyApplications.filter(
      (a) => a.status === 'shortlisted' || a.status === 'interview'
    ).length;
    const pendingReview = companyApplications.filter(
      (a) => a.status === 'submitted' || a.status === 'under_review'
    ).length;
    const declined = companyApplications.filter((a) => a.status === 'rejected').length;
    return { active, totalApps, shortlisted, pendingReview, declined };
  }, [companyJobs, companyApplications]);

  const navItems: DashboardNavItem[] = [
    { id: 'overview', label: 'Recruitment Stats', icon: LayoutDashboard },
    { id: 'post-job', label: 'Post a Job', icon: PlusCircle },
    { id: 'vacancies', label: 'Manage Vacancies', icon: Briefcase, badgeCount: companyJobs.length },
    {
      id: 'applicants',
      label: 'View Applicants',
      icon: Users,
      badgeCount: companyApplications.length,
    },
    { id: 'company', label: 'Company Profile', icon: Building2 },
  ];

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (compName.trim().length < 2) {
      pushToast('Company name required', 'Enter your organization name.', 'error');
      return;
    }
    setSavingCompany(true);
    try {
      await saveCompanyProfile(activeCompany?.id ?? null, {
        name: compName.trim(),
        industry: compIndustry,
        location: compLocation,
        size: compSize.trim() || '10–50 employees',
        foundedYear: Number(compFoundedYear) || new Date().getFullYear(),
        website: compWebsite.trim(),
        email: compEmail.trim() || currentUser?.email || '',
        phone: compPhone.trim(),
        ursbNumber: compUrsb.trim() || 'URSB-PENDING',
        summary: compSummary.trim(),
        mission: compMission.trim(),
      });
    } finally {
      setSavingCompany(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeCompany) return;
    const check = validateImageUploadFile(file);
    if (!check.valid) {
      pushToast('Invalid image', check.error || 'Upload a PNG, JPG, JPEG, or WebP logo.', 'error');
      return;
    }
    setUploadingLogo(true);
    try {
      await uploadCompanyLogo(activeCompany.id, file);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleVerificationSubmit = async () => {
    if (!activeCompany) return;
    if (!compUrsb.trim() || compUrsb.trim().toUpperCase() === 'URSB-PENDING') {
      pushToast('URSB number required', 'Enter your URSB registration number before submitting.', 'error');
      return;
    }
    setSubmittingVerify(true);
    try {
      await submitCompanyForVerification(activeCompany.id, compUrsb.trim());
    } finally {
      setSubmittingVerify(false);
    }
  };

  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const min = Number(salaryMin);
    const max = Number(salaryMax);
    if (jobTitle.trim().length < 4) {
      setPostError('Enter a clear job title (at least 4 characters).');
      return;
    }
    if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max < min) {
      setPostError('Enter a valid UGX salary range where maximum >= minimum.');
      return;
    }
    if (jobSummary.trim().length < 30) {
      setPostError('Provide a role summary of at least 30 characters.');
      return;
    }

    setPostError('');
    setPostingJob(true);
    try {
      const created = await postJob({
        title: jobTitle.trim(),
        category: jobCategory,
        location: jobLocation,
        employmentType: jobType,
        salaryMinUgx: min,
        salaryMaxUgx: max,
        experienceLevel: jobExp,
        deadline,
        summary: jobSummary.trim(),
        responsibilities: jobResponsibilities
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        requirements: jobRequirements
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        benefits: jobBenefits
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      });

      if (created) {
        setJobTitle('');
        setJobSummary('');
        setJobResponsibilities('');
        setJobRequirements('');
        setActiveTab('vacancies');
      }
    } finally {
      setPostingJob(false);
    }
  };

  const renderCompanyProfileForm = () => (
    <div className="space-y-6 max-w-2xl">
      {activeCompany && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <CompanyLogo
              logoKey={activeCompany.logoKey}
              logoUrl={activeCompany.logoUrl}
              name={activeCompany.name}
              brandColor={activeCompany.brandColor}
              size="lg"
            />
            <div>
              <h2 className="font-display text-base font-bold text-[#102A43]">Company Logo</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                PNG, JPG, JPEG, or WebP (max 3 MB). Displayed on your vacancies and profile.
              </p>
            </div>
          </div>
          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-xs font-semibold shrink-0">
            <ImagePlus className="w-4 h-4" />
            {uploadingLogo ? 'Uploading...' : activeCompany.logoUrl ? 'Replace Logo' : 'Upload Logo'}
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              onChange={handleLogoUpload}
              disabled={uploadingLogo}
              className="sr-only"
            />
          </label>
        </div>
      )}

      <form
        onSubmit={handleSaveCompany}
        className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#102A43]">
              {activeCompany ? 'Company Profile' : 'Create Organization Profile'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete your company details to publish vacancies and request URSB verification.
            </p>
          </div>
          {activeCompany && (
            <span
              className={`text-xs font-semibold shrink-0 ${
                activeCompany.verificationStatus === 'verified'
                  ? 'text-[#08A66A]'
                  : activeCompany.verificationStatus === 'rejected'
                    ? 'text-red-600'
                    : 'text-amber-700'
              }`}
            >
              {activeCompany.verificationStatus === 'verified'
                ? 'URSB Verified'
                : activeCompany.verificationStatus === 'rejected'
                  ? 'Verification Declined'
                  : 'Pending Verification'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Company Name</label>
            <input
              type="text"
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              placeholder="e.g. Nile Agro Processors Ltd"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              URSB Registration No.
            </label>
            <input
              type="text"
              value={compUrsb}
              onChange={(e) => setCompUrsb(e.target.value)}
              placeholder="URSB-800200..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Industry</label>
            <select
              value={compIndustry}
              onChange={(e) => setCompIndustry(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            >
              {JOB_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Headquarters City
            </label>
            <select
              value={compLocation}
              onChange={(e) => setCompLocation(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            >
              {UGANDA_LOCATIONS.filter((l) => l !== 'All Locations' && l !== 'Remote Uganda').map(
                (l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Team Size</label>
            <input
              type="text"
              value={compSize}
              onChange={(e) => setCompSize(e.target.value)}
              placeholder="e.g. 50–200 employees"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Founded Year</label>
            <input
              type="number"
              value={compFoundedYear}
              onChange={(e) => setCompFoundedYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Work Email</label>
            <input
              type="email"
              value={compEmail}
              onChange={(e) => setCompEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
            <input
              type="text"
              value={compPhone}
              onChange={(e) => setCompPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Website</label>
          <input
            type="url"
            value={compWebsite}
            onChange={(e) => setCompWebsite(e.target.value)}
            placeholder="https://company.co.ug"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Company Summary</label>
          <textarea
            rows={3}
            value={compSummary}
            onChange={(e) => setCompSummary(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Mission</label>
          <textarea
            rows={2}
            value={compMission}
            onChange={(e) => setCompMission(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={savingCompany}
            className="px-6 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] disabled:opacity-60 text-white text-sm font-semibold"
          >
            {savingCompany
              ? 'Saving...'
              : activeCompany
                ? 'Save Company Profile'
                : 'Create Company Profile'}
          </button>

          {activeCompany && activeCompany.verificationStatus !== 'verified' && (
            <button
              type="button"
              disabled={submittingVerify}
              onClick={handleVerificationSubmit}
              className="px-5 py-2.5 rounded-lg border border-[#102A43] text-[#102A43] hover:bg-slate-50 disabled:opacity-60 text-sm font-semibold"
            >
              {submittingVerify ? 'Submitting...' : 'Submit for URSB Verification'}
            </button>
          )}
        </div>
      </form>
    </div>
  );

  return (
    <DashboardShell
      roleLabel="Employer"
      userName={activeCompany?.name || currentUser?.fullName || 'Employer Workspace'}
      userSubtitle={currentUser?.fullName || 'Hiring Team'}
      avatarUrl={activeCompany?.logoUrl || currentUser?.avatarUrl}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      mobileNavActive={
        activeTab === 'post-job'
          ? 'post-job'
          : activeTab === 'vacancies'
            ? 'manage-jobs'
            : activeTab === 'applicants'
              ? 'applicants'
              : activeTab === 'company'
                ? 'profile'
                : 'dashboard'
      }
      primaryAction={
        <button
          type="button"
          onClick={() => setActiveTab('post-job')}
          className="px-4 py-2 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
        >
          + Post New Job
        </button>
      }
    >
      {dataLoading && !activeCompany ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading employer workspace...
        </div>
      ) : !activeCompany ? (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-sm text-amber-900">
            <p className="font-bold">Complete Organization Setup</p>
            <p className="text-xs mt-1">
              Create your company profile below before posting vacancies or managing candidates.
            </p>
          </div>
          {renderCompanyProfileForm()}
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Verification Status Banner */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <CompanyLogo
                    logoKey={activeCompany.logoKey}
                    logoUrl={activeCompany.logoUrl}
                    name={activeCompany.name}
                    brandColor={activeCompany.brandColor}
                    size="md"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-[#102A43]">
                        {activeCompany.name}
                      </h2>
                      {activeCompany.verificationStatus === 'verified' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#08A66A]">
                          <ShieldCheck className="w-4 h-4" />
                          URSB Verified
                        </span>
                      ) : activeCompany.verificationStatus === 'rejected' ? (
                        <span className="text-xs font-semibold text-red-600">
                          Verification Declined — Update URSB Details
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-amber-700">
                          Verification Pending Review
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activeCompany.industry} · {activeCompany.location}, Uganda · URSB:{' '}
                      <span className="font-mono">{activeCompany.ursbNumber}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('company')}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#102A43] hover:bg-slate-50 shrink-0"
                >
                  Edit Company Profile
                </button>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">Active Vacancies</p>
                  <p className="font-mono text-2xl font-bold text-[#102A43] tabular-nums mt-1">
                    {stats.active}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">Total Applicants</p>
                  <p className="font-mono text-2xl font-bold text-[#102A43] tabular-nums mt-1">
                    {stats.totalApps}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">Shortlisted Candidates</p>
                  <p className="font-mono text-2xl font-bold text-[#08A66A] tabular-nums mt-1">
                    {stats.shortlisted}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">Awaiting Review</p>
                  <p className="font-mono text-2xl font-bold text-[#102A43] tabular-nums mt-1">
                    {stats.pendingReview}
                  </p>
                </div>
              </div>

              {/* Hiring Funnel & Recent Applicants */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                  <h3 className="font-display text-base font-bold text-[#102A43]">
                    Hiring Pipeline Breakdown
                  </h3>
                  {[
                    {
                      label: 'New / Submitted',
                      count: companyApplications.filter((a) => a.status === 'submitted').length,
                      color: 'bg-[#102A43]',
                    },
                    {
                      label: 'Under Review',
                      count: companyApplications.filter((a) => a.status === 'under_review').length,
                      color: 'bg-sky-600',
                    },
                    {
                      label: 'Shortlisted & Interview',
                      count: stats.shortlisted,
                      color: 'bg-[#08A66A]',
                    },
                    {
                      label: 'Declined',
                      count: stats.declined,
                      color: 'bg-slate-400',
                    },
                  ].map((row) => {
                    const pct =
                      stats.totalApps > 0 ? Math.round((row.count / stats.totalApps) * 100) : 0;
                    return (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#102A43]">{row.label}</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {row.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className={`h-full ${row.color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-base font-bold text-[#102A43]">
                      Latest Candidates
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('applicants')}
                      className="text-xs font-semibold text-[#08A66A] hover:underline"
                    >
                      Review All →
                    </button>
                  </div>
                  {companyApplications.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6">
                      No applications received yet. Post or promote a vacancy to attract candidates.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {companyApplications.slice(0, 4).map((app) => {
                        const job = companyJobs.find((j) => j.id === app.jobId);
                        return (
                          <div key={app.id} className="py-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#102A43] truncate">
                                {app.seekerName}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                {job?.title} · {app.seekerLocation}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedApplicant(app);
                                setActiveTab('applicants');
                              }}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50 shrink-0"
                            >
                              Inspect CV
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'post-job' && (
            <form
              onSubmit={handlePostJob}
              className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5 max-w-3xl"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-[#102A43]">Post a New Vacancy</h2>
                <p className="text-sm text-slate-600 mt-1">
                  {activeCompany.verificationStatus === 'verified'
                    ? 'Your verified company can publish directly to JobConnect Uganda’s directory.'
                    : 'Your listing will be reviewed by our verification team until your company URSB verification is approved.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Job Title</label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Mobile Payments Engineer"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select
                    value={jobCategory}
                    onChange={(e) => setJobCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    {JOB_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
                  <select
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    {UGANDA_LOCATIONS.filter((l) => l !== 'All Locations').map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Employment Type
                  </label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value as EmploymentType)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    {(
                      ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'] as EmploymentType[]
                    ).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Experience Level
                  </label>
                  <input
                    type="text"
                    value={jobExp}
                    onChange={(e) => setJobExp(e.target.value)}
                    placeholder="e.g. 3–5 years"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Min Salary (UGX / mo)
                  </label>
                  <input
                    type="number"
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Max Salary (UGX / mo)
                  </label>
                  <input
                    type="number"
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Application Deadline
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Role Summary</label>
                <textarea
                  rows={3}
                  value={jobSummary}
                  onChange={(e) => setJobSummary(e.target.value)}
                  placeholder="Describe the team mission, impact, and daily focus..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Responsibilities (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={jobResponsibilities}
                    onChange={(e) => setJobResponsibilities(e.target.value)}
                    placeholder="Build APIs&#10;Lead code reviews"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Requirements (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={jobRequirements}
                    onChange={(e) => setJobRequirements(e.target.value)}
                    placeholder="3+ years TypeScript&#10;Bachelor's degree"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Benefits (one per line)
                </label>
                <textarea
                  rows={2}
                  value={jobBenefits}
                  onChange={(e) => setJobBenefits(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              {postError && <p className="text-xs font-medium text-red-600">{postError}</p>}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('vacancies')}
                  className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={postingJob}
                  className="px-6 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] disabled:opacity-60 text-white text-sm font-semibold"
                >
                  {postingJob ? 'Publishing...' : 'Publish Vacancy'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'vacancies' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#102A43]">
                  Company Vacancies ({companyJobs.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('post-job')}
                  className="text-xs font-semibold text-[#08A66A] hover:underline shrink-0"
                >
                  + Post Another Job
                </button>
              </div>

              {companyJobs.length === 0 ? (
                <div className="p-8 sm:p-10 text-center space-y-3">
                  <p className="text-sm text-slate-600">You have not posted any vacancies yet.</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('post-job')}
                    className="px-5 py-2.5 rounded-lg bg-[#08A66A] text-white text-xs font-semibold min-h-[44px]"
                  >
                    Post Your First Job
                  </button>
                </div>
              ) : (
                <>
                  {/* Mobile Stacked Vacancy Cards */}
                  <div className="md:hidden divide-y divide-slate-100">
                    {companyJobs.map((job: JobListing) => {
                      const appCount = companyApplications.filter((a) => a.jobId === job.id).length;
                      return (
                        <div key={job.id} className="p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-[#102A43] break-words">
                                {job.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {job.location} · {job.employmentType}
                              </p>
                            </div>
                            <span
                              className={`text-xs font-semibold capitalize shrink-0 ${
                                job.approvalStatus === 'approved'
                                  ? 'text-[#08A66A]'
                                  : job.approvalStatus === 'paused' || job.approvalStatus === 'pending'
                                    ? 'text-amber-700'
                                    : 'text-slate-600'
                              }`}
                            >
                              {job.approvalStatus}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-mono text-[#102A43] tabular-nums">
                              {job.salaryDisplay}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setApplicantFilterJob(job.id);
                                setActiveTab('applicants');
                              }}
                              className="font-semibold text-[#08A66A] hover:underline"
                            >
                              {appCount} {appCount === 1 ? 'Applicant' : 'Applicants'}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {job.approvalStatus === 'approved' ? (
                              <button
                                type="button"
                                onClick={() => void updateJobStatus(job.id, 'paused')}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 min-h-[40px]"
                              >
                                <PauseCircle className="w-3.5 h-3.5" />
                                Pause
                              </button>
                            ) : job.approvalStatus === 'paused' || job.approvalStatus === 'closed' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void updateJobStatus(
                                    job.id,
                                    activeCompany.verificationStatus === 'verified'
                                      ? 'approved'
                                      : 'pending'
                                  )
                                }
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-[#08A66A] hover:bg-[#EAF8F2] min-h-[40px]"
                              >
                                <PlayCircle className="w-3.5 h-3.5" />
                                Reopen
                              </button>
                            ) : null}
                            {job.approvalStatus !== 'closed' && (
                              <button
                                type="button"
                                onClick={() => void updateJobStatus(job.id, 'closed')}
                                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-red-600 hover:bg-red-50 min-h-[40px]"
                              >
                                Close
                              </button>
                            )}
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
                          <th className="px-6 py-3">Vacancy</th>
                          <th className="px-4 py-3">Location</th>
                          <th className="px-4 py-3">Compensation</th>
                          <th className="px-4 py-3 text-right">Applicants</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-6 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {companyJobs.map((job: JobListing) => {
                          const appCount = companyApplications.filter((a) => a.jobId === job.id).length;
                          return (
                            <tr key={job.id} className="hover:bg-slate-50/70">
                              <td className="px-6 py-4">
                                <p className="font-semibold text-[#102A43]">{job.title}</p>
                                <p className="text-xs text-slate-500">
                                  {job.employmentType} · Deadline{' '}
                                  <span className="font-mono">{job.deadline}</span>
                                </p>
                              </td>
                              <td className="px-4 py-4 text-slate-600">{job.location}</td>
                              <td className="px-4 py-4 font-mono text-xs text-[#102A43] tabular-nums">
                                {job.salaryDisplay}
                              </td>
                              <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setApplicantFilterJob(job.id);
                                    setActiveTab('applicants');
                                  }}
                                  className="text-[#08A66A] hover:underline"
                                >
                                  {appCount}
                                </button>
                              </td>
                              <td className="px-4 py-4">
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-semibold capitalize ${
                                    job.approvalStatus === 'approved'
                                      ? 'text-[#08A66A]'
                                      : job.approvalStatus === 'paused' || job.approvalStatus === 'pending'
                                        ? 'text-amber-700'
                                        : 'text-slate-600'
                                  }`}
                                >
                                  {job.approvalStatus}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                                {job.approvalStatus === 'approved' ? (
                                  <button
                                    type="button"
                                    onClick={() => void updateJobStatus(job.id, 'paused')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                  >
                                    <PauseCircle className="w-3.5 h-3.5" />
                                    Pause
                                  </button>
                                ) : job.approvalStatus === 'paused' || job.approvalStatus === 'closed' ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void updateJobStatus(
                                        job.id,
                                        activeCompany.verificationStatus === 'verified'
                                          ? 'approved'
                                          : 'pending'
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-[#08A66A] hover:bg-[#EAF8F2]"
                                  >
                                    <PlayCircle className="w-3.5 h-3.5" />
                                    Reopen
                                  </button>
                                ) : null}
                                {job.approvalStatus !== 'closed' && (
                                  <button
                                    type="button"
                                    onClick={() => void updateJobStatus(job.id, 'closed')}
                                    className="px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-red-600 hover:bg-red-50"
                                  >
                                    Close
                                  </button>
                                )}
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
          )}

          {activeTab === 'applicants' && (
            <div className="space-y-5">
              {/* Filter Toolbar */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
                <select
                  value={applicantFilterJob}
                  onChange={(e) => setApplicantFilterJob(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#102A43] bg-white flex-1"
                >
                  <option value="all">All Company Vacancies ({companyApplications.length})</option>
                  {companyJobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </select>

                <select
                  value={applicantFilterStatus}
                  onChange={(e) => setApplicantFilterStatus(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#102A43] bg-white sm:w-52"
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="interview">Interview</option>
                  <option value="rejected">Declined</option>
                </select>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Applicant List */}
                <div className="lg:col-span-7 space-y-3">
                  {filteredApplications.length === 0 ? (
                    <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-600">
                      No applicants match the selected filter.
                    </div>
                  ) : (
                    filteredApplications.map((app) => {
                      const job = companyJobs.find((j) => j.id === app.jobId);
                      const isSelected = selectedApplicant?.id === app.id;
                      return (
                        <div
                          key={app.id}
                          onClick={() => setSelectedApplicant(app)}
                          className={`bg-white rounded-xl border p-5 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-[#08A66A] ring-1 ring-[#08A66A]'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="font-display text-base font-bold text-[#102A43]">
                                {app.seekerName}
                              </h3>
                              <p className="text-xs text-slate-600 mt-0.5">{app.seekerHeadline}</p>
                              <p className="text-xs text-slate-500 mt-1">
                                Applied for <strong>{job?.title}</strong> · {app.seekerLocation} ·{' '}
                                <span className="font-mono">{app.appliedAt}</span>
                              </p>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize shrink-0 ${
                                app.status === 'shortlisted' || app.status === 'interview'
                                  ? 'bg-[#EAF8F2] text-[#08A66A]'
                                  : app.status === 'rejected'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {app.status.replace('_', ' ')}
                            </span>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void downloadApplicantCv(app);
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A43] hover:text-[#08A66A]"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download CV ({app.cvFileName})
                            </button>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void updateApplicationStatus(app.id, 'shortlisted');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EAF8F2] text-[#08A66A] hover:bg-[#08A66A] hover:text-white text-xs font-semibold transition-colors"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Shortlist
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void updateApplicationStatus(app.id, 'rejected');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-600 hover:text-white text-xs font-semibold transition-colors"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Candidate CV & Detail Inspector */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 sticky top-24">
                  {selectedApplicant ? (
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-semibold text-[#08A66A] uppercase tracking-wider">
                          Candidate Profile
                        </p>
                        <h3 className="font-display text-xl font-bold text-[#102A43] mt-1">
                          {selectedApplicant.seekerName}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {selectedApplicant.seekerEmail} · {selectedApplicant.seekerPhone}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-[#08A66A] shrink-0" />
                          <span className="text-xs font-medium text-[#102A43] truncate">
                            {selectedApplicant.cvFileName}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void downloadApplicantCv(selectedApplicant)}
                          className="px-3 py-1.5 rounded-lg bg-[#102A43] text-white text-xs font-semibold shrink-0"
                        >
                          Download CV
                        </button>
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                          Skills
                        </h4>
                        <p className="text-xs text-[#102A43] leading-relaxed">
                          {selectedApplicant.seekerSkills.length > 0
                            ? selectedApplicant.seekerSkills.join(' · ')
                            : 'No skills listed'}
                        </p>
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                          Cover Note
                        </h4>
                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                          {selectedApplicant.coverNote}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void updateApplicationStatus(selectedApplicant.id, 'shortlisted')
                          }
                          className="flex-1 min-w-[120px] py-2.5 px-3 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-xs font-semibold min-h-[44px]"
                        >
                          Shortlist Candidate
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void updateApplicationStatus(selectedApplicant.id, 'interview')
                          }
                          className="flex-1 min-w-[120px] py-2.5 px-3 rounded-lg bg-[#102A43] text-white text-xs font-semibold min-h-[44px]"
                        >
                          Move to Interview
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void updateApplicationStatus(selectedApplicant.id, 'rejected')
                          }
                          className="px-3.5 py-2.5 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 min-h-[44px]"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-10 text-sm text-slate-500">
                      Select an applicant from the list to preview their cover note, skills, and
                      downloadable CV.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'company' && renderCompanyProfileForm()}
        </>
      )}
    </DashboardShell>
  );
};
