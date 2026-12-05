import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  Briefcase,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { JOB_CATEGORIES, UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { ApplicationStatus, JobListing } from '../types/database';
import { calculateProfileCompletion } from '../services/repository';
import { validateCvFile, validateImageUploadFile } from '../services/fileValidation';
import { DashboardNavItem, DashboardShell } from '../components/DashboardShell';
import { JobCard } from '../components/JobCard';
import { ApplyModal } from '../components/ApplyModal';
import { CompanyLogo } from '../components/BrandMark';

const STATUS_META: Record<
  ApplicationStatus,
  { label: string; step: number; textClass: string; bgClass: string }
> = {
  submitted: {
    label: 'Submitted',
    step: 1,
    textClass: 'text-slate-700',
    bgClass: 'bg-slate-100',
  },
  under_review: {
    label: 'Under Review',
    step: 2,
    textClass: 'text-[#102A43]',
    bgClass: 'bg-blue-50',
  },
  shortlisted: {
    label: 'Shortlisted',
    step: 3,
    textClass: 'text-[#08A66A]',
    bgClass: 'bg-[#EAF8F2]',
  },
  interview: {
    label: 'Interview Stage',
    step: 4,
    textClass: 'text-[#08A66A]',
    bgClass: 'bg-[#EAF8F2]',
  },
  rejected: {
    label: 'Not Selected',
    step: 0,
    textClass: 'text-red-700',
    bgClass: 'bg-red-50',
  },
};

interface SeekerDashboardProps {
  initialTab?: string;
}

export const SeekerDashboard: React.FC<SeekerDashboardProps> = ({ initialTab = 'overview' }) => {
  const {
    seekerProfile,
    updateSeekerProfile,
    uploadSeekerAvatar,
    uploadSeekerCv,
    removeSeekerCv,
    addEducation,
    deleteEducation,
    addExperience,
    deleteExperience,
    addSkill,
    removeSkill,
    completePasswordReset,
    jobs,
    companies,
    savedJobIds,
    applications,
    jobAlerts,
    createJobAlert,
    toggleJobAlert,
    deleteJobAlert,
    navigate,
    pushToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [profileSubTab, setProfileSubTab] = useState<'info' | 'education' | 'experience' | 'skills'>('info');
  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Profile form state synced when Supabase profile hydrates
  const [fullName, setFullName] = useState(seekerProfile.fullName);
  const [phone, setPhone] = useState(seekerProfile.phone);
  const [location, setLocation] = useState(seekerProfile.location);
  const [preferredCategory, setPreferredCategory] = useState(seekerProfile.preferredCategory);
  const [headline, setHeadline] = useState(seekerProfile.headline);
  const [bio, setBio] = useState(seekerProfile.bio);
  const [newSkill, setNewSkill] = useState('');

  useEffect(() => {
    setFullName(seekerProfile.fullName);
    setPhone(seekerProfile.phone);
    setLocation(seekerProfile.location);
    setPreferredCategory(seekerProfile.preferredCategory);
    setHeadline(seekerProfile.headline);
    setBio(seekerProfile.bio);
  }, [
    seekerProfile.fullName,
    seekerProfile.phone,
    seekerProfile.location,
    seekerProfile.preferredCategory,
    seekerProfile.headline,
    seekerProfile.bio,
  ]);

  // Education & Experience add forms
  const [eduDegree, setEduDegree] = useState('');
  const [eduInstitution, setEduInstitution] = useState('');
  const [eduYear, setEduYear] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expCompany, setExpCompany] = useState('');
  const [expPeriod, setExpPeriod] = useState('');
  const [expSummary, setExpSummary] = useState('');

  // Alert creation state
  const [alertTitle, setAlertTitle] = useState('');
  const [alertKeyword, setAlertKeyword] = useState('');
  const [alertLocation, setAlertLocation] = useState('Kampala');
  const [alertCategory, setAlertCategory] = useState<string>(JOB_CATEGORIES[0]);
  const [alertFrequency, setAlertFrequency] = useState<'Daily' | 'Weekly'>('Daily');

  // Password settings form
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const completion = useMemo(() => calculateProfileCompletion(seekerProfile), [seekerProfile]);

  const myApplications = useMemo(
    () => applications.filter((a) => a.seekerId === seekerProfile.id),
    [applications, seekerProfile.id]
  );

  const savedJobs = useMemo(
    () => jobs.filter((j) => savedJobIds.includes(j.id) && j.approvalStatus === 'approved'),
    [jobs, savedJobIds]
  );

  const recommendedJobs = useMemo(() => {
    const approved = jobs.filter((j) => j.approvalStatus === 'approved');
    return approved
      .filter(
        (j) =>
          j.category === seekerProfile.preferredCategory ||
          j.location === seekerProfile.location ||
          seekerProfile.skills.some((s) =>
            j.title.toLowerCase().includes(s.toLowerCase()) ||
            j.summary.toLowerCase().includes(s.toLowerCase())
          )
      )
      .slice(0, 4);
  }, [jobs, seekerProfile]);

  const navItems: DashboardNavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Profile & CV', icon: User },
    { id: 'recommended', label: 'Recommended Jobs', icon: Sparkles, badgeCount: recommendedJobs.length },
    { id: 'saved', label: 'Saved Jobs', icon: Bookmark, badgeCount: savedJobs.length },
    { id: 'applications', label: 'My Applications', icon: Briefcase, badgeCount: myApplications.length },
    { id: 'alerts', label: 'Job Alerts', icon: Bell, badgeCount: jobAlerts.filter((a) => a.active).length },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      pushToast('Invalid name', 'Full name cannot be empty.', 'error');
      return;
    }
    await updateSeekerProfile({
      fullName: fullName.trim(),
      phone: phone.trim(),
      location,
      preferredCategory,
      headline: headline.trim(),
      bio: bio.trim(),
    });
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateImageUploadFile(file);
    if (!check.valid) {
      pushToast('Invalid photo', check.error || 'Upload PNG, JPG, JPEG, or WebP.', 'error');
      return;
    }
    setUploadingAvatar(true);
    try {
      await uploadSeekerAvatar(file);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAddSkill = async () => {
    const cleaned = newSkill.trim();
    if (!cleaned) return;
    if (seekerProfile.skills.includes(cleaned)) {
      setNewSkill('');
      return;
    }
    await addSkill(cleaned);
    setNewSkill('');
  };

  const handleRemoveSkill = async (skill: string) => {
    await removeSkill(skill);
  };

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateCvFile(file);
    if (!check.valid) {
      pushToast('Invalid CV', check.error || 'Please upload a PDF, DOC, or DOCX under 5 MB.', 'error');
      return;
    }
    setUploadingCv(true);
    try {
      await uploadSeekerCv(file);
    } finally {
      setUploadingCv(false);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitle.trim() || !alertKeyword.trim()) {
      pushToast('Missing fields', 'Provide an alert title and keyword.', 'error');
      return;
    }
    await createJobAlert({
      title: alertTitle.trim(),
      keyword: alertKeyword.trim(),
      location: alertLocation,
      category: alertCategory,
      frequency: alertFrequency,
      active: true,
    });
    setAlertTitle('');
    setAlertKeyword('');
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setPasswordMsg('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg('Passwords do not match.');
      return;
    }
    setPasswordMsg('');
    setUpdatingPassword(true);
    try {
      const res = await completePasswordReset(newPassword);
      if (!res.ok) {
        setPasswordMsg(res.error || 'Unable to update password.');
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleAddEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduDegree.trim() || !eduInstitution.trim() || !eduYear.trim()) {
      pushToast('Missing fields', 'Enter degree, institution, and graduation year.', 'error');
      return;
    }
    await addEducation({
      degree: eduDegree.trim(),
      institution: eduInstitution.trim(),
      year: eduYear.trim(),
    });
    setEduDegree('');
    setEduInstitution('');
    setEduYear('');
  };

  const handleDeleteEducation = async (id: string) => {
    await deleteEducation(id);
  };

  const handleAddExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !expCompany.trim() || !expPeriod.trim()) {
      pushToast('Missing fields', 'Enter job title, company name, and period.', 'error');
      return;
    }
    await addExperience({
      title: expTitle.trim(),
      company: expCompany.trim(),
      period: expPeriod.trim(),
      summary: expSummary.trim() || 'Contributed to key team deliverables.',
    });
    setExpTitle('');
    setExpCompany('');
    setExpPeriod('');
    setExpSummary('');
  };

  const handleDeleteExperience = async (id: string) => {
    await deleteExperience(id);
  };

  return (
    <DashboardShell
      roleLabel="Job Seeker"
      userName={seekerProfile.fullName}
      userSubtitle={seekerProfile.location}
      avatarUrl={seekerProfile.avatarUrl}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      mobileNavActive={activeTab === 'saved' ? 'wishlist' : 'profile'}
      primaryAction={
        <button
          type="button"
          onClick={() => navigate('/jobs')}
          className="px-4 py-2 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
        >
          Find New Jobs
        </button>
      }
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Profile Completion Indicator */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#102A43]">
                  Profile Completion
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Complete profiles are 3x more likely to be shortlisted by Ugandan employers.
                </p>
              </div>
              <div className="text-right">
                <span className="font-mono text-2xl font-bold text-[#08A66A] tabular-nums">
                  {completion.percent}%
                </span>
              </div>
            </div>

            <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#08A66A] rounded-full transition-all duration-300"
                style={{ width: `${completion.percent}%` }}
              />
            </div>

            {completion.missingItems.length > 0 ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <span>Next step: {completion.missingItems[0]}</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="font-semibold text-[#08A66A] hover:underline"
                >
                  Complete Profile →
                </button>
              </div>
            ) : (
              <p className="mt-3 text-xs font-medium text-[#08A66A] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Your candidate profile and CV are 100% ready for recruiters.
              </p>
            )}
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Applications Sent</p>
              <p className="font-mono text-2xl font-bold text-[#102A43] tabular-nums mt-1">
                {myApplications.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Shortlisted / Interview</p>
              <p className="font-mono text-2xl font-bold text-[#08A66A] tabular-nums mt-1">
                {
                  myApplications.filter(
                    (a) => a.status === 'shortlisted' || a.status === 'interview'
                  ).length
                }
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Saved Vacancies</p>
              <p className="font-mono text-2xl font-bold text-[#102A43] tabular-nums mt-1">
                {savedJobs.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Active Job Alerts</p>
              <p className="font-mono text-2xl font-bold text-[#102A43] tabular-nums mt-1">
                {jobAlerts.filter((a) => a.active).length}
              </p>
            </div>
          </div>

          {/* Recent Applications + Recommended Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-[#102A43]">
                  Recent Application Status
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('applications')}
                  className="text-xs font-semibold text-[#08A66A] hover:underline"
                >
                  View All
                </button>
              </div>
              {myApplications.length === 0 ? (
                <p className="text-sm text-slate-500 py-6">
                  You haven’t submitted any applications yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myApplications.slice(0, 4).map((app) => {
                    const job = jobs.find((j) => j.id === app.jobId);
                    const company = companies.find((c) => c.id === job?.companyId);
                    const meta = STATUS_META[app.status];
                    return (
                      <div key={app.id} className="py-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#102A43] truncate">
                            {job?.title || 'Vacancy'}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {company?.name} · Applied <span className="font-mono">{app.appliedAt}</span>
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold shrink-0 ${meta.bgClass} ${meta.textClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-[#102A43]">CV on File</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="text-xs font-semibold text-[#08A66A] hover:underline"
                >
                  Manage CV
                </button>
              </div>

              {seekerProfile.cvFileName ? (
                <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 flex items-start gap-3">
                  <FileText className="w-5 h-5 text-[#08A66A] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#102A43] truncate">
                      {seekerProfile.cvFileName}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono">
                      {seekerProfile.cvFileSize || '420 KB'} · Updated {seekerProfile.cvUpdatedAt}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">No CV uploaded yet.</p>
              )}

              <div className="mt-5 pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Top Skills
                </p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {seekerProfile.skills.join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="space-y-6">
          {/* Horizontal Four-Tab Profile Navigation */}
          <div
            role="tablist"
            aria-label="Profile sections"
            className="bg-[#111827] p-1.5 rounded-xl grid grid-cols-4 gap-1"
          >
            {(
              [
                { id: 'info', label: 'Info', icon: User },
                { id: 'education', label: 'Education', icon: GraduationCap },
                { id: 'experience', label: 'Experience', icon: Briefcase },
                { id: 'skills', label: 'Skills', icon: Wrench },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSelected = profileSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setProfileSubTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-[#9CA3AF] hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {profileSubTab === 'info' && (
            <div className="space-y-6">
              {/* Profile Picture Panel */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {seekerProfile.avatarUrl ? (
                    <img
                      src={seekerProfile.avatarUrl}
                      alt={seekerProfile.fullName}
                      className="w-14 h-14 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-[#102A43] text-white font-bold text-lg flex items-center justify-center shrink-0">
                      {(seekerProfile.fullName || 'J')[0]}
                    </div>
                  )}
                  <div>
                    <h2 className="font-display text-base font-bold text-[#102A43]">Profile Photo</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      PNG, JPG, JPEG, or WebP under 3 MB.
                    </p>
                  </div>
                </div>
                <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#102A43] shrink-0">
                  <Camera className="w-4 h-4" />
                  {uploadingAvatar
                    ? 'Uploading...'
                    : seekerProfile.avatarUrl
                      ? 'Change Photo'
                      : 'Upload Photo'}
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                    onChange={handleAvatarUpload}
                    disabled={uploadingAvatar}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* CV Upload Panel */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
                <h2 className="font-display text-lg font-bold text-[#102A43]">
                  CV / Resume Document
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Upload your latest CV in PDF, DOC, or DOCX format (max 5 MB) to your private
                  candidate vault.
                </p>

                <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-xl border-2 border-dashed border-slate-300 bg-[#F4F7FA]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#08A66A] shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#102A43] truncate">
                        {seekerProfile.cvFileName || 'No CV uploaded yet'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {seekerProfile.cvFileName
                          ? `${seekerProfile.cvFileSize || 'Uploaded'} · Last updated ${seekerProfile.cvUpdatedAt}`
                          : 'Accepted formats: .PDF, .DOC, .DOCX'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-xs font-semibold transition-colors">
                      <Upload className="w-4 h-4" />
                      {uploadingCv
                        ? 'Uploading...'
                        : seekerProfile.cvFileName
                          ? 'Replace CV'
                          : 'Upload CV'}
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={handleCvUpload}
                        disabled={uploadingCv}
                        className="sr-only"
                      />
                    </label>
                    {seekerProfile.cvFileName && (
                      <button
                        type="button"
                        onClick={() => void removeSeekerCv()}
                        className="px-3 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:text-red-600 bg-white"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Personal & Career Info Form */}
              <form
                onSubmit={handleSaveProfile}
                className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5"
              >
                <h2 className="font-display text-lg font-bold text-[#102A43]">
                  Personal & Career Info
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Location
                    </label>
                    <select
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#08A66A] focus:outline-none"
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
                      Preferred Sector
                    </label>
                    <select
                      value={preferredCategory}
                      onChange={(e) => setPreferredCategory(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#08A66A] focus:outline-none"
                    >
                      {JOB_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Professional Headline
                  </label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Career Summary
                  </label>
                  <textarea
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors"
                  >
                    Save Info Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {profileSubTab === 'education' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#102A43]">
                  Education Background
                </h2>
                {seekerProfile.education.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No education entries added yet. Use the form below to add your qualifications.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {seekerProfile.education.map((edu) => (
                      <div key={edu.id} className="py-3.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-bold text-[#102A43]">{edu.degree}</p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {edu.institution} · <span className="font-mono">{edu.year}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteEducation(edu.id)}
                          aria-label={`Remove ${edu.degree}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleAddEducation}
                className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold text-[#102A43]">Add Education</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Degree / Certificate
                    </label>
                    <input
                      type="text"
                      value={eduDegree}
                      onChange={(e) => setEduDegree(e.target.value)}
                      placeholder="e.g. Bachelor of Commerce (Finance)"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Institution
                    </label>
                    <input
                      type="text"
                      value={eduInstitution}
                      onChange={(e) => setEduInstitution(e.target.value)}
                      placeholder="e.g. Makerere University Business School"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Graduation Year
                    </label>
                    <input
                      type="text"
                      value={eduYear}
                      onChange={(e) => setEduYear(e.target.value)}
                      placeholder="e.g. 2024"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#08A66A] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors"
                >
                  Add Education Entry
                </button>
              </form>
            </div>
          )}

          {profileSubTab === 'experience' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#102A43]">Work Experience</h2>
                {seekerProfile.experience.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No work experience entries added yet. Add your recent roles below.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {seekerProfile.experience.map((exp) => (
                      <div key={exp.id} className="py-4 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#102A43]">{exp.title}</p>
                          <p className="text-xs font-medium text-slate-600">
                            {exp.company} · <span className="font-mono">{exp.period}</span>
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">{exp.summary}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteExperience(exp.id)}
                          aria-label={`Remove ${exp.title}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleAddExperience}
                className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold text-[#102A43]">Add Experience</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Job Title
                    </label>
                    <input
                      type="text"
                      value={expTitle}
                      onChange={(e) => setExpTitle(e.target.value)}
                      placeholder="e.g. Operations Analyst"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Company & City
                    </label>
                    <input
                      type="text"
                      value={expCompany}
                      onChange={(e) => setExpCompany(e.target.value)}
                      placeholder="e.g. Tugende, Kampala"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Period
                    </label>
                    <input
                      type="text"
                      value={expPeriod}
                      onChange={(e) => setExpPeriod(e.target.value)}
                      placeholder="e.g. Jan 2022 – Nov 2024"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Key Impact Summary
                    </label>
                    <textarea
                      rows={3}
                      value={expSummary}
                      onChange={(e) => setExpSummary(e.target.value)}
                      placeholder="Describe measurable achievements in this role..."
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors"
                >
                  Add Experience Entry
                </button>
              </form>
            </div>
          )}

          {profileSubTab === 'skills' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#102A43]">
                  Core Skills & Expertise
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Skills added here improve your job recommendations and recruiter search matching.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {seekerProfile.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F7FA] border border-slate-200 text-xs font-medium text-[#102A43]"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 max-w-md">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add skill (e.g. Financial Modeling)"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#08A66A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-4 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-sm font-semibold"
                >
                  Add Skill
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={45}
                    value={seekerProfile.yearsExperience}
                    onChange={(e) =>
                      updateSeekerProfile({ yearsExperience: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#08A66A] focus:outline-none"
                  />
                </div>
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200 cursor-pointer">
                  <span className="text-xs font-semibold text-[#102A43]">
                    Visible to Verified Recruiters
                  </span>
                  <input
                    type="checkbox"
                    checked={seekerProfile.openToRecruiters}
                    onChange={(e) => updateSeekerProfile({ openToRecruiters: e.target.checked })}
                    className="w-4 h-4 accent-[#08A66A]"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'recommended' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102A43]">
                Recommended for {seekerProfile.preferredCategory}
              </h2>
              <p className="text-sm text-slate-600">
                Matched using your skills, preferred industry, and Ugandan location.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="text-xs font-semibold text-[#08A66A] hover:underline shrink-0"
            >
              Browse All Jobs →
            </button>
          </div>
          {recommendedJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              company={companies.find((c) => c.id === job.companyId)}
              onApplyClick={(target) => setApplyingJob(target)}
            />
          ))}
        </div>
      )}

      {activeTab === 'saved' && (
        <div className="space-y-4">
          {savedJobs.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
              <Bookmark className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <h2 className="font-display text-lg font-bold text-[#102A43]">No Saved Jobs Yet</h2>
              <p className="text-sm text-slate-600 mt-1">
                Bookmark vacancies while browsing so you can review and apply later.
              </p>
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="mt-4 px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-semibold"
              >
                Explore Vacancies
              </button>
            </div>
          ) : (
            savedJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                company={companies.find((c) => c.id === job.companyId)}
                onApplyClick={(target) => setApplyingJob(target)}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'applications' && (
        <div className="space-y-4">
          {myApplications.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
              <h2 className="font-display text-lg font-bold text-[#102A43]">
                No Applications Submitted
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Once you apply to vacancies, track employer shortlisting and interview status here.
              </p>
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="mt-4 px-5 py-2.5 rounded-lg bg-[#08A66A] text-white text-sm font-semibold"
              >
                Find Jobs to Apply
              </button>
            </div>
          ) : (
            myApplications.map((app) => {
              const job = jobs.find((j) => j.id === app.jobId);
              const company = companies.find((c) => c.id === job?.companyId);
              const meta = STATUS_META[app.status];
              const stages = ['Submitted', 'Under Review', 'Shortlisted', 'Interview'];

              return (
                <div
                  key={app.id}
                  className="bg-white rounded-xl border border-slate-200 p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <CompanyLogo
                        logoKey={company?.logoKey || 'generic'}
                        logoUrl={company?.logoUrl}
                        name={company?.name || 'Employer'}
                        brandColor={company?.brandColor}
                        size="md"
                      />
                      <div>
                        <button
                          type="button"
                          onClick={() => job && navigate(`/jobs/${job.id}`)}
                          className="font-display text-lg font-bold text-[#102A43] hover:text-[#08A66A] text-left"
                        >
                          {job?.title}
                        </button>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {company?.name} · {job?.location} · Applied{' '}
                          <span className="font-mono">{app.appliedAt}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          CV Submitted: <span className="font-medium">{app.cvFileName}</span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${meta.bgClass} ${meta.textClass}`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {meta.label}
                    </span>
                  </div>

                  {/* Application Status Tracking Bar */}
                  {app.status !== 'rejected' && (
                    <div className="grid grid-cols-4 gap-2 pt-2">
                      {stages.map((stage, idx) => {
                        const active = meta.step >= idx + 1;
                        return (
                          <div key={stage} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full ${
                                active ? 'bg-[#08A66A]' : 'bg-slate-200'
                              }`}
                            />
                            <p
                              className={`text-[11px] font-medium ${
                                active ? 'text-[#102A43]' : 'text-slate-400'
                              }`}
                            >
                              {stage}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateAlert}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#102A43] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#08A66A]" />
              Create Job Alert
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Alert Name</label>
              <input
                type="text"
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                placeholder="e.g. Kampala Banking Roles"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#08A66A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Keyword</label>
              <input
                type="text"
                value={alertKeyword}
                onChange={(e) => setAlertKeyword(e.target.value)}
                placeholder="e.g. Credit Analyst, React"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#08A66A] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
                <select
                  value={alertLocation}
                  onChange={(e) => setAlertLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {UGANDA_LOCATIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Frequency</label>
                <select
                  value={alertFrequency}
                  onChange={(e) => setAlertFrequency(e.target.value as 'Daily' | 'Weekly')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={alertCategory}
                onChange={(e) => setAlertCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {JOB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold"
            >
              Save Job Alert
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {jobAlerts.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
                No job alerts configured yet.
              </div>
            ) : (
              jobAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-display text-base font-bold text-[#102A43]">{alert.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {alert.keyword} · {alert.location} · {alert.frequency} digest
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleJobAlert(alert.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        alert.active
                          ? 'border-[#08A66A] bg-[#EAF8F2] text-[#08A66A]'
                          : 'border-slate-200 text-slate-500'
                      }`}
                    >
                      {alert.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteJobAlert(alert.id)}
                      aria-label={`Delete alert ${alert.title}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-6 max-w-2xl">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#102A43]">
              Privacy & Notification Preferences
            </h2>
            <label className="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <div>
                <p className="text-sm font-semibold text-[#102A43]">Open to Recruiter Search</p>
                <p className="text-xs text-slate-500">
                  Allow verified Ugandan employers to discover your profile and CV.
                </p>
              </div>
              <input
                type="checkbox"
                checked={seekerProfile.openToRecruiters}
                onChange={(e) => updateSeekerProfile({ openToRecruiters: e.target.checked })}
                className="w-4 h-4 accent-[#08A66A]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <div>
                <p className="text-sm font-semibold text-[#102A43]">Instant Email Job Alerts</p>
                <p className="text-xs text-slate-500">
                  Receive notifications when new jobs match your alerts.
                </p>
              </div>
              <input
                type="checkbox"
                checked={seekerProfile.emailAlertsEnabled}
                onChange={(e) => updateSeekerProfile({ emailAlertsEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#08A66A]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 py-2">
              <div>
                <p className="text-sm font-semibold text-[#102A43]">Weekly Career Digest</p>
                <p className="text-xs text-slate-500">
                  Summary of new Kampala & regional hiring trends every Monday.
                </p>
              </div>
              <input
                type="checkbox"
                checked={seekerProfile.weeklyDigestEnabled}
                onChange={(e) => updateSeekerProfile({ weeklyDigestEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#08A66A]"
              />
            </label>
          </div>

          <form
            onSubmit={handlePasswordUpdate}
            className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#102A43]">Update Password</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            {passwordMsg && <p className="text-xs text-red-600">{passwordMsg}</p>}
            <button
              type="submit"
              disabled={updatingPassword}
              className="px-5 py-2.5 rounded-lg bg-[#102A43] disabled:opacity-60 text-white text-sm font-semibold"
            >
              {updatingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}

      <ApplyModal
        job={applyingJob}
        company={companies.find((c) => c.id === applyingJob?.companyId)}
        onClose={() => setApplyingJob(null)}
      />
    </DashboardShell>
  );
};
