import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Headphones,
  ImagePlus,
  LayoutDashboard,
  Mail,
  PauseCircle,
  PlayCircle,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { ApplicationDeliveryMode, EmploymentType, JobApplication, JobListing } from '../types/database';
import { DashboardNavItem, DashboardShell } from '../components/DashboardShell';
import { CompanyLogo } from '../components/BrandMark';
import { SearchableCombobox } from '../components/SearchableCombobox';
import { NotificationsPanel } from '../components/NotificationsPanel';
import { UserSupportPanel } from '../components/UserSupportPanel';
import { validateImageUploadFile } from '../services/fileValidation';
import { BRAND } from '../config/brand';

interface EmployerDashboardProps {
  initialTab?: string;
}

export const EmployerDashboard: React.FC<EmployerDashboardProps> = ({ initialTab = 'overview' }) => {
  const {
    activeCompany,
    companies,
    jobs,
    applications,
    sectors,
    subcategories,
    jobTitles,
    currentUser,
    dataLoading,
    saveCompanyProfile,
    uploadCompanyLogo,
    submitCompanyForVerification,
    postJob,
    updateJobStatus,
    updateApplicationStatus,
    withdrawApplication,
    retryApplicationEmail,
    updateEmployerEmailSettings,
    requestEmployerEmailVerification,
    confirmEmployerEmailVerification,
    downloadApplicantCv,
    notifications,
    navigate,
    pushToast,
  } = useApp();

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const activeSectors = useMemo(() => sectors.filter((s) => s.isActive), [sectors]);

  const [activeTab, setActiveTab] = useState(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const [applicantFilterJob, setApplicantFilterJob] = useState('all');
  const [applicantFilterStatus, setApplicantFilterStatus] = useState('all');
  const [selectedApplicantId, setSelectedApplicantId] = useState<string | null>(null);
  const [retryingEmailId, setRetryingEmailId] = useState<string | null>(null);
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  // Company profile form
  const [compName, setCompName] = useState('');
  const [compSectorId, setCompSectorId] = useState('');
  const [compIndustry, setCompIndustry] = useState('');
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

  // Application Email Delivery & Verification settings
  const [appEmailInput, setAppEmailInput] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<ApplicationDeliveryMode>('both');
  const [savingEmailSettings, setSavingEmailSettings] = useState(false);
  const [sendingVerifyCode, setSendingVerifyCode] = useState(false);
  const [confirmingVerifyCode, setConfirmingVerifyCode] = useState(false);
  const [verificationCodeSent, setVerificationCodeSent] = useState(false);
  const [verificationCodeInput, setVerificationCodeInput] = useState('');

  useEffect(() => {
    if (activeCompany) {
      setCompName(activeCompany.name);
      setCompIndustry(activeCompany.industry);
      const matched =
        (activeCompany.sectorId && activeSectors.find((s) => s.id === activeCompany.sectorId)) ||
        activeSectors.find(
          (s) => s.name.toLowerCase() === (activeCompany.industry || '').trim().toLowerCase()
        );
      setCompSectorId(matched?.id || activeCompany.sectorId || '');
      setCompLocation(activeCompany.location);
      setCompSize(activeCompany.size);
      setCompFoundedYear(String(activeCompany.foundedYear));
      setCompWebsite(activeCompany.website);
      setCompEmail(activeCompany.email);
      setAppEmailInput(activeCompany.applicationEmail || activeCompany.email || '');
      setDeliveryMode(activeCompany.applicationDeliveryMode || 'both');
      setCompPhone(activeCompany.phone);
      setCompUrsb(activeCompany.ursbNumber);
      setCompSummary(activeCompany.summary);
      setCompMission(activeCompany.mission);
    } else if (currentUser) {
      setCompEmail(currentUser.email);
      setAppEmailInput(currentUser.email);
      setCompPhone(currentUser.phone || '+256 ');
      setCompLocation(currentUser.location || 'Kampala');
    }
  }, [activeCompany, activeSectors, currentUser]);

  useEffect(() => {
    if (!compSectorId && !compIndustry && activeSectors.length > 0) {
      setCompSectorId(activeSectors[0].id);
      setCompIndustry(activeSectors[0].name);
    }
  }, [activeSectors, compIndustry, compSectorId]);

  // Post a job form (Cascading Sector -> Subcategory -> Job Title or Custom Title)
  const [jobSectorId, setJobSectorId] = useState('');
  const [jobSubcategoryId, setJobSubcategoryId] = useState('');
  const [jobTitleId, setJobTitleId] = useState('');
  const [isCustomTitle, setIsCustomTitle] = useState(false);
  const [customJobTitle, setCustomJobTitle] = useState('');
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

  const sectorSubcategories = useMemo(
    () => subcategories.filter((sub) => sub.isActive && sub.sectorId === jobSectorId),
    [subcategories, jobSectorId]
  );

  const subcategoryTitles = useMemo(
    () => jobTitles.filter((t) => t.isActive && t.subcategoryId === jobSubcategoryId),
    [jobTitles, jobSubcategoryId]
  );

  useEffect(() => {
    if (!jobSectorId && activeSectors.length > 0) {
      const preferred =
        (activeCompany?.sectorId && activeSectors.find((s) => s.id === activeCompany.sectorId)) ||
        (activeCompany?.industry &&
          activeSectors.find(
            (s) => s.name.toLowerCase() === activeCompany.industry.trim().toLowerCase()
          )) ||
        activeSectors[0];
      if (preferred) {
        setJobSectorId(preferred.id);
      }
    }
  }, [activeCompany, activeSectors, jobSectorId]);

  useEffect(() => {
    if (!jobSectorId) {
      setJobSubcategoryId('');
      return;
    }
    const valid = sectorSubcategories.some((sub) => sub.id === jobSubcategoryId);
    if (!valid) {
      setJobSubcategoryId(sectorSubcategories[0]?.id || '');
      setJobTitleId('');
    }
  }, [jobSectorId, jobSubcategoryId, sectorSubcategories]);

  useEffect(() => {
    if (!jobSubcategoryId) {
      setJobTitleId('');
      return;
    }
    const valid = subcategoryTitles.some((t) => t.id === jobTitleId);
    if (!valid) {
      setJobTitleId('');
    }
  }, [jobSubcategoryId, jobTitleId, subcategoryTitles]);

  const companyJobs = useMemo(
    () => (activeCompany ? jobs.filter((j) => j.companyId === activeCompany.id) : []),
    [jobs, activeCompany]
  );

  const companyApplications = useMemo(() => {
    const jobIds = new Set(companyJobs.map((j) => j.id));
    return applications.filter((a) => jobIds.has(a.jobId));
  }, [applications, companyJobs]);

  const mySubmittedApplications = useMemo(
    () => (currentUser ? applications.filter((a) => a.seekerId === currentUser.id) : []),
    [applications, currentUser]
  );

  const filteredApplications = useMemo(() => {
    return companyApplications.filter((a) => {
      if (applicantFilterJob !== 'all' && a.jobId !== applicantFilterJob) return false;
      if (applicantFilterStatus !== 'all' && a.status !== applicantFilterStatus) return false;
      return true;
    });
  }, [companyApplications, applicantFilterJob, applicantFilterStatus]);

  const selectedApplicant = useMemo(
    () => companyApplications.find((a) => a.id === selectedApplicantId) || null,
    [companyApplications, selectedApplicantId]
  );

  const stats = useMemo(() => {
    const active = companyJobs.filter((j) => j.approvalStatus === 'approved').length;
    const totalApps = companyApplications.length;
    const totalViews = companyJobs.reduce((sum, j) => sum + (j.viewsCount || 0), 0);
    const mostViewedJob =
      companyJobs.length > 0
        ? [...companyJobs].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))[0]
        : null;
    const newApps = companyApplications.filter((a) => a.status === 'submitted').length;
    const reviewed = companyApplications.filter((a) => a.status === 'under_review').length;
    const shortlisted = companyApplications.filter(
      (a) => a.status === 'shortlisted' || a.status === 'interview'
    ).length;
    const pendingReview = newApps + reviewed;
    const declined = companyApplications.filter((a) => a.status === 'rejected').length;
    return {
      active,
      totalApps,
      totalViews,
      mostViewedJob,
      newApps,
      reviewed,
      shortlisted,
      pendingReview,
      declined,
    };
  }, [companyJobs, companyApplications]);

  const handleSelectApplicant = (app: JobApplication) => {
    setSelectedApplicantId(app.id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.requestAnimationFrame(() => {
        inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const handleRetryEmail = async (applicationId: string) => {
    setRetryingEmailId(applicationId);
    try {
      await retryApplicationEmail(applicationId);
    } finally {
      setRetryingEmailId(null);
    }
  };

  const handleSaveEmailSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany) return;
    const clean = appEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      pushToast('Valid email required', 'Enter a valid application receiving email address.', 'error');
      return;
    }
    setSavingEmailSettings(true);
    try {
      await updateEmployerEmailSettings(activeCompany.id, {
        applicationEmail: clean,
        applicationDeliveryMode: deliveryMode,
      });
    } finally {
      setSavingEmailSettings(false);
    }
  };

  const handleSendEmailVerification = async () => {
    if (!activeCompany) return;
    const clean = appEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      pushToast('Valid email required', 'Enter a valid email address to verify.', 'error');
      return;
    }
    setSendingVerifyCode(true);
    try {
      const res = await requestEmployerEmailVerification(activeCompany.id, clean);
      if (res.ok) {
        setVerificationCodeSent(true);
        setVerificationCodeInput('');
      }
    } finally {
      setSendingVerifyCode(false);
    }
  };

  const handleConfirmEmailVerification = async () => {
    if (!activeCompany) return;
    const clean = appEmailInput.trim().toLowerCase();
    if (!/^\d{6}$/.test(verificationCodeInput.trim())) {
      pushToast('Enter 6-digit code', 'Enter the 6-digit code sent to your email.', 'error');
      return;
    }
    setConfirmingVerifyCode(true);
    try {
      const res = await confirmEmployerEmailVerification(
        activeCompany.id,
        clean,
        verificationCodeInput.trim()
      );
      if (res.ok) {
        setVerificationCodeSent(false);
        setVerificationCodeInput('');
      }
    } finally {
      setConfirmingVerifyCode(false);
    }
  };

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
    {
      id: 'my-applications',
      label: 'My Applications',
      icon: FileText,
      badgeCount: mySubmittedApplications.length,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badgeCount: unreadNotificationsCount,
    },
    { id: 'support', label: 'Support', icon: Headphones },
    { id: 'company', label: 'Company Profile', icon: Building2 },
  ];

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (compName.trim().length < 2) {
      pushToast('Company name required', 'Enter your organization name.', 'error');
      return;
    }
    const chosenSector = activeSectors.find((s) => s.id === compSectorId);
    const industryName = chosenSector?.name || compIndustry.trim();
    if (!industryName) {
      pushToast('Industry required', 'Select your organization sector.', 'error');
      return;
    }
    setSavingCompany(true);
    try {
      await saveCompanyProfile(activeCompany?.id ?? null, {
        name: compName.trim(),
        industry: industryName,
        sectorId: chosenSector?.id || compSectorId || undefined,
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
    const selectedSector = activeSectors.find((s) => s.id === jobSectorId);
    const selectedSub = sectorSubcategories.find((sub) => sub.id === jobSubcategoryId);
    const selectedTitleOption = subcategoryTitles.find((t) => t.id === jobTitleId);
    const resolvedTitle = isCustomTitle
      ? customJobTitle.trim()
      : selectedTitleOption?.title || '';

    if (!selectedSector) {
      setPostError('Select an employment sector for this vacancy.');
      return;
    }
    if (!selectedSub) {
      setPostError('Select a subcategory under the chosen sector.');
      return;
    }
    if (resolvedTitle.length < 3) {
      setPostError(
        isCustomTitle
          ? 'Enter a custom job title (at least 3 characters).'
          : 'Select a job title or switch to custom job title entry.'
      );
      return;
    }

    const min = Number(salaryMin);
    const max = Number(salaryMax);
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
        title: resolvedTitle,
        category: selectedSector.name,
        sectorId: selectedSector.id,
        subcategoryId: selectedSub.id,
        subcategoryName: selectedSub.name,
        jobTitleId: isCustomTitle ? undefined : selectedTitleOption?.id,
        isCustomTitle,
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
        setJobTitleId('');
        setCustomJobTitle('');
        setIsCustomTitle(false);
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
              <h2 className="text-base font-semibold text-[#102A43]">Company Logo</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                PNG, JPG, JPEG, or WebP (max 3 MB). Displayed on your vacancies and profile.
              </p>
            </div>
          </div>
          <label className="relative overflow-hidden cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-xs font-semibold shrink-0">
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
            <h2 className="type-section-title text-xl text-[#102A43]">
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
                  ? 'text-[#047857]'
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
            <label className="block type-label text-slate-600 mb-1">Company Name</label>
            <input
              type="text"
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              placeholder="e.g. Nile Agro Processors Ltd"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block type-label text-slate-600 mb-1">
              URSB Registration No.
            </label>
            <input
              type="text"
              value={compUrsb}
              onChange={(e) => setCompUrsb(e.target.value)}
              placeholder="URSB-800200..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="comp-sector" className="block type-label text-slate-600 mb-1">
              Industry Sector
            </label>
            <SearchableCombobox
              id="comp-sector"
              options={activeSectors.map((s) => ({
                value: s.id,
                label: s.name,
              }))}
              value={compSectorId}
              onChange={(nextId) => {
                setCompSectorId(nextId);
                const found = activeSectors.find((s) => s.id === nextId);
                if (found) setCompIndustry(found.name);
              }}
              placeholder={compIndustry || 'Select industry sector'}
              searchPlaceholder="Search sectors..."
              emptyMessage="No matching sectors found"
            />
          </div>
          <div>
            <label className="block type-label text-slate-600 mb-1">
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
            <label className="block type-label text-slate-600 mb-1">Team Size</label>
            <input
              type="text"
              value={compSize}
              onChange={(e) => setCompSize(e.target.value)}
              placeholder="e.g. 50–200 employees"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block type-label text-slate-600 mb-1">Founded Year</label>
            <input
              type="number"
              value={compFoundedYear}
              onChange={(e) => setCompFoundedYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block type-label text-slate-600 mb-1">Work Email</label>
            <input
              type="email"
              value={compEmail}
              onChange={(e) => setCompEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block type-label text-slate-600 mb-1">Phone</label>
            <input
              type="text"
              value={compPhone}
              onChange={(e) => setCompPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block type-label text-slate-600 mb-1">Website</label>
          <input
            type="url"
            value={compWebsite}
            onChange={(e) => setCompWebsite(e.target.value)}
            placeholder="https://company.co.ug"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block type-label text-slate-600 mb-1">Company Summary</label>
          <textarea
            rows={3}
            value={compSummary}
            onChange={(e) => setCompSummary(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block type-label text-slate-600 mb-1">Mission</label>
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
            className="px-6 py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] disabled:opacity-60 text-white text-sm font-semibold"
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

      {activeCompany && (
        <form
          onSubmit={handleSaveEmailSettings}
          className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h2 className="type-section-title text-xl text-[#102A43] flex items-center gap-2">
                <Mail className="w-5 h-5 text-[#047857]" />
                Application Email & Delivery Settings
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Configure where new candidate applications and CV download links are delivered.
              </p>
            </div>
            {activeCompany.applicationEmailVerified &&
            (activeCompany.applicationEmail || activeCompany.email).toLowerCase() ===
              appEmailInput.trim().toLowerCase() ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] bg-[#EAF8F2] px-2.5 py-1 rounded-md shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Email
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md shrink-0">
                <AlertTriangle className="w-3.5 h-3.5" />
                Verification Pending
              </span>
            )}
          </div>

          <div>
            <label htmlFor="employer-app-email" className="block type-label text-slate-600 mb-1">
              Receiving Email for Applications
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="employer-app-email"
                type="email"
                value={appEmailInput}
                onChange={(e) => {
                  setAppEmailInput(e.target.value);
                  setVerificationCodeSent(false);
                }}
                placeholder="careers@company.co.ug"
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
              {(!activeCompany.applicationEmailVerified ||
                (activeCompany.applicationEmail || activeCompany.email).toLowerCase() !==
                  appEmailInput.trim().toLowerCase()) && (
                <button
                  type="button"
                  disabled={sendingVerifyCode}
                  onClick={() => void handleSendEmailVerification()}
                  className="px-4 py-2.5 rounded-lg border border-[#102A43] text-[#102A43] hover:bg-slate-50 disabled:opacity-60 text-xs font-semibold shrink-0 min-h-[44px]"
                >
                  {sendingVerifyCode ? 'Sending Code...' : 'Verify Email'}
                </button>
              )}
            </div>
          </div>

          {verificationCodeSent && (
            <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-2.5">
              <p className="text-xs font-semibold text-[#102A43]">
                Enter the 6-digit verification code sent to {appEmailInput.trim().toLowerCase()}
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={verificationCodeInput}
                  onChange={(e) => setVerificationCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit code"
                  className="sm:w-44 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono tracking-widest bg-white min-h-[44px]"
                />
                <button
                  type="button"
                  disabled={confirmingVerifyCode}
                  onClick={() => void handleConfirmEmailVerification()}
                  className="px-4 py-2 rounded-lg bg-[#047857] hover:bg-[#036348] disabled:opacity-60 text-white text-xs font-semibold min-h-[44px]"
                >
                  {confirmingVerifyCode ? 'Verifying...' : 'Confirm Code'}
                </button>
              </div>
            </div>
          )}

          <div>
            <p className="type-label text-slate-600 mb-2">Delivery Preference</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'both' as ApplicationDeliveryMode,
                  title: 'Email + Dashboard',
                  desc: 'Recommended: instant Resend email plus full dashboard view.',
                },
                {
                  id: 'email' as ApplicationDeliveryMode,
                  title: 'Email Delivery',
                  desc: 'Prioritize instant application alerts to your inbox.',
                },
                {
                  id: 'dashboard' as ApplicationDeliveryMode,
                  title: 'Dashboard Only',
                  desc: 'Disable employer application emails and review in portal.',
                },
              ].map((opt) => {
                const selected = deliveryMode === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`cursor-pointer p-3.5 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'border-[#047857] bg-[#EAF8F2]/50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="application-delivery-mode"
                        checked={selected}
                        onChange={() => setDeliveryMode(opt.id)}
                        className="accent-[#047857]"
                      />
                      <span className="text-xs font-semibold text-[#102A43]">{opt.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{opt.desc}</p>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={savingEmailSettings}
              className="px-5 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] disabled:opacity-60 text-white text-sm font-semibold min-h-[44px]"
            >
              {savingEmailSettings ? 'Saving Preferences...' : 'Save Delivery Settings'}
            </button>
          </div>
        </form>
      )}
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
          className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-[#047857] hover:bg-[#036348] text-white text-[11px] sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-[38px]"
        >
          + Post Job
        </button>
      }
    >
      {dataLoading && !activeCompany ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading employer workspace...
        </div>
      ) : activeTab === 'my-applications' ? (
        <div className="space-y-4 max-w-4xl">
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="type-section-title text-xl text-[#102A43]">My Submitted Applications</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Track roles you have applied for, inspect delivery references, or withdraw active applications.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="px-4 py-2 rounded-lg bg-[#047857] hover:bg-[#036348] text-white text-xs font-semibold shrink-0 min-h-[40px]"
            >
              Browse Jobs
            </button>
          </div>

          {mySubmittedApplications.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
              <p className="text-sm text-slate-600">
                You have not submitted any job applications yet.
              </p>
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-xs font-semibold min-h-[44px]"
              >
                Find Vacancies
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {mySubmittedApplications.map((app) => {
                const job = jobs.find((j) => j.id === app.jobId);
                const comp = companies.find((c) => c.id === job?.companyId);
                const canWithdraw =
                  app.status === 'submitted' || app.status === 'under_review';
                return (
                  <div
                    key={app.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-[#102A43] break-words">
                          {job?.title || 'Job Vacancy'}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-xs font-semibold capitalize ${
                            app.status === 'shortlisted' || app.status === 'interview'
                              ? 'bg-[#EAF8F2] text-[#047857]'
                              : app.status === 'rejected'
                                ? 'bg-red-50 text-red-700'
                                : app.status === 'under_review'
                                  ? 'bg-sky-50 text-sky-700'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {app.status === 'under_review'
                            ? 'Reviewed'
                            : app.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 break-words">
                        {comp?.name || 'Verified Employer'} · Submitted {app.appliedAt}
                        {app.applicationReference ? ` · Ref ${app.applicationReference}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        CV: <span className="font-medium text-[#102A43]">{app.cvFileName}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {job && (
                        <button
                          type="button"
                          onClick={() => navigate(`/jobs/${job.id}`)}
                          className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50 min-h-[40px]"
                        >
                          View Vacancy
                        </button>
                      )}
                      {canWithdraw && (
                        <button
                          type="button"
                          onClick={() => void withdrawApplication(app.id)}
                          className="px-3.5 py-2 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 min-h-[40px]"
                        >
                          Withdraw
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeTab === 'support' ? (
        <UserSupportPanel />
      ) : activeTab === 'notifications' ? (
        <NotificationsPanel />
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
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="type-card-title text-lg text-[#102A43]">
                        {activeCompany.name}
                      </h2>
                      {activeCompany.verificationStatus === 'verified' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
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
                      <span className="tabular-nums">{activeCompany.ursbNumber}</span>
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
                  <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                    {stats.active}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">Total Applicants</p>
                  <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                    {stats.totalApps}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">Shortlisted Candidates</p>
                  <p className="text-2xl font-semibold text-[#047857] tabular-nums mt-1">
                    {stats.shortlisted}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">Awaiting Review</p>
                  <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                    {stats.pendingReview}
                  </p>
                </div>
              </div>

              {/* Job Performance Summary */}
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#102A43]">Job Performance Summary</h3>
                    <p className="text-xs text-slate-500">
                      Unique vacancy engagement across all posted listings
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('vacancies')}
                    className="text-xs font-semibold text-[#047857] hover:underline"
                  >
                    View Vacancy Breakdown →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-200/80 p-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Eye className="w-3.5 h-3.5 text-[#047857]" />
                      <span>Total Views Across All Jobs</span>
                    </div>
                    <p className="text-xl font-semibold text-[#102A43] tabular-nums mt-1.5">
                      {stats.totalViews.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-200/80 p-4 min-w-0">
                    <p className="text-xs text-slate-500">Most Viewed Job</p>
                    {stats.mostViewedJob ? (
                      <>
                        <p className="text-sm font-semibold text-[#102A43] truncate mt-1.5">
                          {stats.mostViewedJob.title}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5 inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {stats.mostViewedJob.viewsCount.toLocaleString()}{' '}
                            {stats.mostViewedJob.viewsCount === 1 ? 'view' : 'views'}
                          </span>
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-slate-500 mt-1.5">No vacancies yet</p>
                    )}
                  </div>
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-200/80 p-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Users className="w-3.5 h-3.5 text-[#102A43]" />
                      <span>Total Applications</span>
                    </div>
                    <p className="text-xl font-semibold text-[#102A43] tabular-nums mt-1.5">
                      {stats.totalApps.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Hiring Funnel & Recent Applicants */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 min-w-0 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
                  <h3 className="text-base font-semibold text-[#102A43]">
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
                      color: 'bg-[#047857]',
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

                <div className="lg:col-span-7 min-w-0 bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-base font-bold text-[#102A43]">
                      Latest Candidates
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('applicants')}
                      className="text-xs font-semibold text-[#047857] hover:underline"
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
                                setSelectedApplicantId(app.id);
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
                <h2 className="type-section-title text-xl text-[#102A43]">Post a New Vacancy</h2>
                <p className="text-sm text-slate-600 mt-1">
                  {activeCompany.verificationStatus === 'verified'
                    ? `Your verified company can publish directly to ${BRAND.name}’s directory.`
                    : 'Your listing will be reviewed by our verification team until your company URSB verification is approved.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="post-sector" className="block type-label text-slate-600 mb-1">
                    1. Employment Sector <span className="text-red-600">*</span>
                  </label>
                  <SearchableCombobox
                    id="post-sector"
                    options={activeSectors.map((s) => ({
                      value: s.id,
                      label: s.name,
                    }))}
                    value={jobSectorId}
                    onChange={(nextSectorId) => {
                      setJobSectorId(nextSectorId);
                      setPostError('');
                    }}
                    placeholder="Select employment sector"
                    searchPlaceholder="Search all sectors..."
                    emptyMessage="No matching sectors found"
                  />
                </div>

                <div>
                  <label htmlFor="post-subcategory" className="block type-label text-slate-600 mb-1">
                    2. Subcategory <span className="text-red-600">*</span>
                  </label>
                  <SearchableCombobox
                    id="post-subcategory"
                    disabled={!jobSectorId || sectorSubcategories.length === 0}
                    options={sectorSubcategories.map((sub) => ({
                      value: sub.id,
                      label: sub.name,
                    }))}
                    value={jobSubcategoryId}
                    onChange={(nextSubId) => {
                      setJobSubcategoryId(nextSubId);
                      setPostError('');
                    }}
                    placeholder={
                      jobSectorId ? 'Select subcategory' : 'Select a sector first'
                    }
                    searchPlaceholder="Search subcategories..."
                    emptyMessage="No matching subcategories found"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <label htmlFor="post-job-title" className="block type-label text-slate-600">
                      3. Job Title <span className="text-red-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomTitle((prev) => !prev);
                        setPostError('');
                      }}
                      className="text-xs font-semibold text-[#047857] hover:underline"
                    >
                      {isCustomTitle ? 'Choose from standard job titles' : '+ Enter custom job title'}
                    </button>
                  </div>

                  {isCustomTitle ? (
                    <input
                      id="post-job-title"
                      type="text"
                      value={customJobTitle}
                      onChange={(e) => {
                        setCustomJobTitle(e.target.value);
                        setPostError('');
                      }}
                      placeholder="Enter custom role title (e.g. Regional Mobile Money Lead)"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] focus:border-[#047857] focus:outline-none"
                    />
                  ) : (
                    <SearchableCombobox
                      id="post-job-title"
                      disabled={!jobSubcategoryId}
                      options={subcategoryTitles.map((t) => ({
                        value: t.id,
                        label: t.title,
                      }))}
                      value={jobTitleId}
                      onChange={(nextTitleId) => {
                        setJobTitleId(nextTitleId);
                        setPostError('');
                      }}
                      placeholder={
                        jobSubcategoryId
                          ? 'Search and select job title'
                          : 'Select a subcategory first'
                      }
                      searchPlaceholder="Search job titles in subcategory..."
                      emptyMessage="No standard title matched your search"
                      customActionLabel="Use a custom job title"
                      onCustomAction={(typed) => {
                        setIsCustomTitle(true);
                        if (typed) setCustomJobTitle(typed);
                      }}
                    />
                  )}
                </div>

                <div>
                  <label className="block type-label text-slate-600 mb-1">Location</label>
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
                  <label className="block type-label text-slate-600 mb-1">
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
                  <label className="block type-label text-slate-600 mb-1">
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
                  <label className="block type-label text-slate-600 mb-1">
                    Min Salary (UGX / mo)
                  </label>
                  <input
                    type="number"
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Max Salary (UGX / mo)
                  </label>
                  <input
                    type="number"
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block type-label text-slate-600 mb-1">
                    Application Deadline
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block type-label text-slate-600 mb-1">Role Summary</label>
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
                  <label className="block type-label text-slate-600 mb-1">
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
                  <label className="block type-label text-slate-600 mb-1">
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
                <label className="block type-label text-slate-600 mb-1">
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

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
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
                  className="px-6 py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] disabled:opacity-60 text-white text-sm font-semibold"
                >
                  {postingJob ? 'Publishing...' : 'Publish Vacancy'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'vacancies' && (
            <div className="space-y-5">
              {/* Job Performance Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Eye className="w-3.5 h-3.5 text-[#047857]" />
                    <span>Total Views Across All Jobs</span>
                  </div>
                  <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                    {stats.totalViews.toLocaleString()}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 min-w-0">
                  <p className="text-xs text-slate-500">Most Viewed Job</p>
                  {stats.mostViewedJob ? (
                    <>
                      <p className="text-sm font-semibold text-[#102A43] truncate mt-1.5">
                        {stats.mostViewedJob.title}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums mt-0.5 inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {stats.mostViewedJob.viewsCount.toLocaleString()}{' '}
                          {stats.mostViewedJob.viewsCount === 1 ? 'view' : 'views'}
                        </span>
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500 mt-1.5">—</p>
                  )}
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Users className="w-3.5 h-3.5 text-[#102A43]" />
                    <span>Total Applications</span>
                  </div>
                  <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                    {stats.totalApps.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[#102A43]">
                    Company Vacancies ({companyJobs.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('post-job')}
                    className="text-xs font-semibold text-[#047857] hover:underline shrink-0"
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
                      className="px-5 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold min-h-[44px]"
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
                                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                  Published {job.postedDate || job.postedAt} · Deadline {job.deadline}
                                </p>
                              </div>
                              <span
                                className={`text-xs font-semibold capitalize shrink-0 ${
                                  job.approvalStatus === 'approved'
                                    ? 'text-[#047857]'
                                    : job.approvalStatus === 'paused' || job.approvalStatus === 'pending'
                                      ? 'text-amber-700'
                                      : 'text-slate-600'
                                }`}
                              >
                                {job.approvalStatus}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="inline-flex items-center gap-1.5 text-slate-600 tabular-nums">
                                <Eye className="w-3.5 h-3.5 text-slate-400" />
                                <span>
                                  {job.viewsCount.toLocaleString()}{' '}
                                  {job.viewsCount === 1 ? 'view' : 'views'}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setApplicantFilterJob(job.id);
                                  setActiveTab('applicants');
                                }}
                                className="font-semibold text-[#047857] hover:underline"
                              >
                                {appCount} {appCount === 1 ? 'Applicant' : 'Applicants'}
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => navigate(`/jobs/${job.id}`)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-[#102A43] hover:bg-slate-50 min-h-[40px]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Preview
                              </button>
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
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-[#047857] hover:bg-[#EAF8F2] min-h-[40px]"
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
                            <th className="px-6 py-3">Job Title</th>
                            <th className="px-4 py-3">Published</th>
                            <th className="px-4 py-3">Deadline</th>
                            <th className="px-4 py-3 text-right">Total Views</th>
                            <th className="px-4 py-3 text-right">Applications</th>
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
                                    {job.location} · {job.employmentType} ·{' '}
                                    <span className="font-mono tabular-nums">{job.salaryDisplay}</span>
                                  </p>
                                </td>
                                <td className="px-4 py-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                  {job.postedDate || job.postedAt}
                                </td>
                                <td className="px-4 py-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                  {job.deadline}
                                </td>
                                <td className="px-4 py-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                                  <span className="inline-flex items-center justify-end gap-1.5">
                                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                                    {job.viewsCount.toLocaleString()}
                                  </span>
                                </td>
                                <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setApplicantFilterJob(job.id);
                                      setActiveTab('applicants');
                                    }}
                                    className="text-[#047857] hover:underline"
                                  >
                                    {appCount}
                                  </button>
                                </td>
                                <td className="px-4 py-4">
                                  <span
                                    className={`inline-flex items-center gap-1 text-xs font-semibold capitalize ${
                                      job.approvalStatus === 'approved'
                                        ? 'text-[#047857]'
                                        : job.approvalStatus === 'paused' || job.approvalStatus === 'pending'
                                          ? 'text-amber-700'
                                          : 'text-slate-600'
                                    }`}
                                  >
                                    {job.approvalStatus}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/jobs/${job.id}`)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-[#102A43] hover:bg-slate-50"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    Preview
                                  </button>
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
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-[#047857] hover:bg-[#EAF8F2]"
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
            </div>
          )}

          {activeTab === 'applicants' && (
            <div className="space-y-5">
              {/* Applicant Statistics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">Total Applications</p>
                  <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                    {stats.totalApps}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">New Applications</p>
                  <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                    {stats.newApps}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">Reviewed</p>
                  <p className="text-2xl font-semibold text-sky-700 tabular-nums mt-1">
                    {stats.reviewed}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">Shortlisted</p>
                  <p className="text-2xl font-semibold text-[#047857] tabular-nums mt-1">
                    {stats.shortlisted}
                  </p>
                </div>
              </div>

              {/* Delivery Email Banner + Filter Toolbar */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-600 min-w-0">
                    <Mail className="w-4 h-4 text-[#047857] shrink-0" />
                    <span>
                      Receiving email:{' '}
                      <strong className="text-[#102A43] break-all">
                        {activeCompany.applicationEmail || activeCompany.email}
                      </strong>
                    </span>
                    <span
                      className={`font-semibold ${
                        activeCompany.applicationEmailVerified ? 'text-[#047857]' : 'text-amber-700'
                      }`}
                    >
                      ·{' '}
                      {activeCompany.applicationEmailVerified ? 'Verified' : 'Unverified'} · Mode:{' '}
                      {activeCompany.applicationDeliveryMode === 'dashboard'
                        ? 'Dashboard Only'
                        : activeCompany.applicationDeliveryMode === 'email'
                          ? 'Email'
                          : 'Email & Dashboard'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('company')}
                    className="text-xs font-semibold text-[#047857] hover:underline self-start sm:self-auto shrink-0"
                  >
                    Email Delivery Settings →
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <select
                    value={applicantFilterJob}
                    onChange={(e) => setApplicantFilterJob(e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#102A43] bg-white flex-1 min-h-[42px]"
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
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#102A43] bg-white sm:w-52 min-h-[42px]"
                  >
                    <option value="all">All Statuses</option>
                    <option value="submitted">New / Submitted</option>
                    <option value="under_review">Reviewed</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interview">Interview</option>
                    <option value="rejected">Declined</option>
                    <option value="withdrawn">Withdrawn</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Applicant List */}
                <div className="lg:col-span-7 min-w-0 space-y-3">
                  {filteredApplications.length === 0 ? (
                    <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-600">
                      No applicants match the selected filter.
                    </div>
                  ) : (
                    filteredApplications.map((app) => {
                      const job = companyJobs.find((j) => j.id === app.jobId);
                      const isSelected = selectedApplicant?.id === app.id;
                      const isWithdrawn = app.status === 'withdrawn';
                      const canRetryEmail =
                        !isWithdrawn &&
                        activeCompany.applicationDeliveryMode !== 'dashboard' &&
                        (app.emailDeliveryStatus === 'failed' ||
                          app.emailDeliveryStatus === 'pending');

                      return (
                        <div
                          key={app.id}
                          onClick={() => handleSelectApplicant(app)}
                          className={`bg-white rounded-xl border p-4 sm:p-5 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-[#047857] ring-1 ring-[#047857]'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="text-base font-semibold text-[#102A43] break-words">
                                {app.seekerName}
                              </h3>
                              {app.seekerHeadline && (
                                <p className="text-xs text-slate-600 mt-0.5 break-words">
                                  {app.seekerHeadline}
                                </p>
                              )}
                              <p className="text-xs text-slate-500 mt-1 break-words">
                                Applied for{' '}
                                <span className="font-medium text-[#102A43]">{job?.title}</span> ·{' '}
                                <span className="tabular-nums">{app.appliedAt}</span>
                                {app.applicationReference && (
                                  <>
                                    {' '}
                                    ·{' '}
                                    <span className="font-mono text-[11px] text-slate-600">
                                      {app.applicationReference}
                                    </span>
                                  </>
                                )}
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                                <span
                                  className={`font-medium ${
                                    app.emailDeliveryStatus === 'sent'
                                      ? 'text-[#047857]'
                                      : app.emailDeliveryStatus === 'failed'
                                        ? 'text-red-600'
                                        : app.emailDeliveryStatus === 'skipped'
                                          ? 'text-slate-500'
                                          : 'text-amber-700'
                                  }`}
                                >
                                  {app.emailDeliveryStatus === 'sent'
                                    ? 'Email Delivered'
                                    : app.emailDeliveryStatus === 'failed'
                                      ? 'Email Delivery Failed'
                                      : app.emailDeliveryStatus === 'skipped'
                                        ? 'Dashboard Delivery'
                                        : 'Email Pending'}
                                </span>
                                {canRetryEmail && (
                                  <button
                                    type="button"
                                    disabled={retryingEmailId === app.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void handleRetryEmail(app.id);
                                    }}
                                    className="inline-flex items-center gap-1 text-[#102A43] font-semibold hover:text-[#047857] underline disabled:opacity-50"
                                  >
                                    <RefreshCw
                                      className={`w-3 h-3 ${
                                        retryingEmailId === app.id ? 'animate-spin' : ''
                                      }`}
                                    />
                                    {retryingEmailId === app.id ? 'Retrying...' : 'Retry Email'}
                                  </button>
                                )}
                              </div>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize shrink-0 ${
                                app.status === 'shortlisted' || app.status === 'interview'
                                  ? 'bg-[#EAF8F2] text-[#047857]'
                                  : app.status === 'rejected'
                                    ? 'bg-red-50 text-red-700'
                                    : app.status === 'under_review'
                                      ? 'bg-sky-50 text-sky-700'
                                      : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {app.status === 'under_review'
                                ? 'Reviewed'
                                : app.status.replace('_', ' ')}
                            </span>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void downloadApplicantCv(app);
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A43] hover:text-[#047857] min-h-[36px]"
                            >
                              <Download className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate max-w-[200px]">
                                Download CV ({app.cvFileName})
                              </span>
                            </button>

                            {!isWithdrawn && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {app.status === 'submitted' && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void updateApplicationStatus(app.id, 'under_review');
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white text-xs font-semibold transition-colors min-h-[36px]"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    Mark Reviewed
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void updateApplicationStatus(app.id, 'shortlisted');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF8F2] text-[#047857] hover:bg-[#047857] hover:text-white text-xs font-semibold transition-colors min-h-[36px]"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Shortlist
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void updateApplicationStatus(app.id, 'interview');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#102A43] text-white hover:bg-[#0B1F33] text-xs font-semibold transition-colors min-h-[36px]"
                                >
                                  Interview
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void updateApplicationStatus(app.id, 'rejected');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-600 hover:text-white text-xs font-semibold transition-colors min-h-[36px]"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Candidate CV & Detail Inspector */}
                <div
                  ref={inspectorRef}
                  className="lg:col-span-5 min-w-0 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 lg:sticky lg:top-24"
                >
                  {selectedApplicant ? (
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="type-eyebrow text-[#047857]">Candidate Profile</p>
                          {selectedApplicant.applicationReference && (
                            <span className="font-mono text-[11px] text-slate-500">
                              {selectedApplicant.applicationReference}
                            </span>
                          )}
                        </div>
                        <h3 className="type-section-title text-xl text-[#102A43] mt-1 break-words">
                          {selectedApplicant.seekerName}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5 break-all">
                          {selectedApplicant.seekerEmail}
                          {selectedApplicant.seekerPhone ? ` · ${selectedApplicant.seekerPhone}` : ''}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 tabular-nums">
                          Submitted {selectedApplicant.appliedAt} · Last updated{' '}
                          {selectedApplicant.updatedAt}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-[#047857] shrink-0" />
                          <span className="text-xs font-medium text-[#102A43] truncate">
                            {selectedApplicant.cvFileName}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void downloadApplicantCv(selectedApplicant)}
                          className="px-3 py-2 rounded-lg bg-[#102A43] text-white text-xs font-semibold shrink-0 min-h-[36px]"
                        >
                          Download CV
                        </button>
                      </div>

                      {selectedApplicant.emailDeliveryStatus === 'failed' &&
                        activeCompany.applicationDeliveryMode !== 'dashboard' && (
                          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-amber-900">
                                Email Notification Failed
                              </p>
                              <p className="text-[11px] text-amber-800 mt-0.5 break-words">
                                {selectedApplicant.emailDeliveryError ||
                                  'The application was saved safely, though Resend delivery failed.'}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={retryingEmailId === selectedApplicant.id}
                              onClick={() => void handleRetryEmail(selectedApplicant.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#102A43] text-white text-xs font-semibold shrink-0 disabled:opacity-60"
                            >
                              {retryingEmailId === selectedApplicant.id ? 'Sending...' : 'Retry Email'}
                            </button>
                          </div>
                        )}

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
                          Cover Letter
                        </h4>
                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">
                          {selectedApplicant.coverNote.trim()
                            ? selectedApplicant.coverNote
                            : 'No cover letter provided.'}
                        </p>
                      </div>

                      {selectedApplicant.status === 'withdrawn' ? (
                        <div className="p-3 rounded-lg bg-slate-100 text-xs text-slate-600 font-medium">
                          Candidate withdrew this application on {selectedApplicant.withdrawnAt || selectedApplicant.updatedAt}.
                        </div>
                      ) : (
                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void updateApplicationStatus(selectedApplicant.id, 'under_review')
                            }
                            className="flex-1 min-w-[115px] py-2.5 px-3 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 text-xs font-semibold min-h-[44px]"
                          >
                            Mark Reviewed
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateApplicationStatus(selectedApplicant.id, 'shortlisted')
                            }
                            className="flex-1 min-w-[115px] py-2.5 px-3 rounded-lg bg-[#047857] hover:bg-[#036348] text-white text-xs font-semibold min-h-[44px]"
                          >
                            Shortlist
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateApplicationStatus(selectedApplicant.id, 'interview')
                            }
                            className="flex-1 min-w-[115px] py-2.5 px-3 rounded-lg bg-[#102A43] text-white text-xs font-semibold min-h-[44px]"
                          >
                            Interview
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
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-sm text-slate-500">
                      Select an applicant from the list to inspect details, read their cover letter,
                      and download their CV.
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
