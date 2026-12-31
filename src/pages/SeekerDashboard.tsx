import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Headphones,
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
import { UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { ApplicationStatus, JobListing } from '../types/database';
import { calculateProfileCompletion } from '../services/repository';
import { validateCvFile, validateImageUploadFile } from '../services/fileValidation';
import { DashboardNavItem, DashboardShell } from '../components/DashboardShell';
import { JobCard } from '../components/JobCard';
import { ApplyModal } from '../components/ApplyModal';
import { CompanyLogo } from '../components/BrandMark';
import { SearchableCombobox } from '../components/SearchableCombobox';
import { NotificationsPanel } from '../components/NotificationsPanel';
import { UserSupportPanel } from '../components/UserSupportPanel';
import {
  JobCategoryDropdown,
  parseCategoryList,
  serializeCategoryList,
} from '../components/JobCategoryDropdown';
import { BRAND } from '../config/brand';

type ProfileStepId = 'info' | 'education' | 'experience' | 'skills';

const PROFILE_STEPS: Array<{
  id: ProfileStepId;
  stepNum: number;
  shortLabel: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'info', stepNum: 1, shortLabel: 'Info', title: 'Personal Information', icon: User },
  {
    id: 'education',
    stepNum: 2,
    shortLabel: 'Education',
    title: 'Education',
    icon: GraduationCap,
  },
  {
    id: 'experience',
    stepNum: 3,
    shortLabel: 'Experience',
    title: 'Work Experience',
    icon: Briefcase,
  },
  { id: 'skills', stepNum: 4, shortLabel: 'Skills', title: 'Skills', icon: Wrench },
];

const SUGGESTED_SKILLS_BY_SECTOR: Record<string, string[]> = {
  'Engineering & IT': [
    'TypeScript',
    'React',
    'SQL',
    'Python',
    'Cloud Infrastructure',
    'REST APIs',
  ],
  'Finance & Accounting': [
    'Financial Modeling',
    'IFRS Reporting',
    'Excel & Power BI',
    'Audit & Compliance',
    'QuickBooks',
    'Credit Risk Analysis',
  ],
  'Telecoms & Networks': [
    'Network Operations',
    'Fiber Infrastructure',
    'LTE / 5G Optimization',
    'Customer Retention',
    'Project Management',
    'SLA Reporting',
  ],
  default: [
    'Project Management',
    'Data Analysis',
    'Stakeholder Communication',
    'Microsoft Excel',
    'Report Writing',
    'Leadership',
  ],
};

function getSuggestedSkillsForSectorName(name: string): string[] {
  const lower = name.toLowerCase();
  if (lower.includes('tech') || lower.includes('it') || lower.includes('engineering')) {
    return SUGGESTED_SKILLS_BY_SECTOR['Engineering & IT'];
  }
  if (lower.includes('finance') || lower.includes('account') || lower.includes('bank')) {
    return SUGGESTED_SKILLS_BY_SECTOR['Finance & Accounting'];
  }
  if (lower.includes('telecom') || lower.includes('network')) {
    return SUGGESTED_SKILLS_BY_SECTOR['Telecoms & Networks'];
  }
  return SUGGESTED_SKILLS_BY_SECTOR.default;
}

const EMPLOYMENT_TYPE_OPTIONS = [
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
  'Self-employed',
];

interface ProfileDraftState {
  activeStep: ProfileStepId;
  fullName?: string;
  phone?: string;
  location?: string;
  preferredCategory?: string;
  headline?: string;
  bio?: string;
  eduInstitution: string;
  eduQualification: string;
  eduCourse: string;
  eduStartYear: string;
  eduCompletionYear: string;
  eduCurrentlyStudying: boolean;
  expTitle: string;
  expCompany: string;
  expEmploymentType: string;
  expStartDate: string;
  expEndDate: string;
  expCurrentlyWorking: boolean;
  expDescription: string;
}

const DEFAULT_DRAFT: ProfileDraftState = {
  activeStep: 'info',
  eduInstitution: '',
  eduQualification: '',
  eduCourse: '',
  eduStartYear: '',
  eduCompletionYear: '',
  eduCurrentlyStudying: false,
  expTitle: '',
  expCompany: '',
  expEmploymentType: 'Full-time',
  expStartDate: '',
  expEndDate: '',
  expCurrentlyWorking: false,
  expDescription: '',
};

function readProfileDraft(userId: string): ProfileDraftState | null {
  if (!userId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`jobconnect_profile_draft_${userId}`);
    if (!raw) return null;
    return { ...DEFAULT_DRAFT, ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

function writeProfileDraft(userId: string, draft: ProfileDraftState): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`jobconnect_profile_draft_${userId}`, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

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
    textClass: 'text-[#047857]',
    bgClass: 'bg-[#EAF8F2]',
  },
  interview: {
    label: 'Interview Stage',
    step: 4,
    textClass: 'text-[#047857]',
    bgClass: 'bg-[#EAF8F2]',
  },
  rejected: {
    label: 'Not Selected',
    step: 0,
    textClass: 'text-red-700',
    bgClass: 'bg-red-50',
  },
  withdrawn: {
    label: 'Withdrawn',
    step: 0,
    textClass: 'text-slate-600',
    bgClass: 'bg-slate-100',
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
    sectors,
    subcategories,
    resolveSectorForJob,
    savedJobIds,
    applications,
    withdrawApplication,
    jobAlerts,
    createJobAlert,
    toggleJobAlert,
    deleteJobAlert,
    notifications,
    navigate,
    pushToast,
  } = useApp();

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const activeSectors = useMemo(() => sectors.filter((s) => s.isActive), [sectors]);
  const sectorNames = useMemo(() => activeSectors.map((s) => s.name), [activeSectors]);
  const activeSubcategories = useMemo(
    () => subcategories.filter((sub) => sub.isActive),
    [subcategories]
  );
  const sectorNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const sec of activeSectors) map.set(sec.id, sec.name);
    return map;
  }, [activeSectors]);

  const [activeTab, setActiveTab] = useState(initialTab);
  const [profileSubTab, setProfileSubTab] = useState<ProfileStepId>('info');
  const [profileJustCompleted, setProfileJustCompleted] = useState(false);
  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<string | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [savingStep, setSavingStep] = useState(false);

  const draftLoadedForRef = useRef<string>('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Step 1: Personal Information state
  const [fullName, setFullName] = useState(seekerProfile.fullName);
  const [phone, setPhone] = useState(seekerProfile.phone);
  const [location, setLocation] = useState(seekerProfile.location || 'Kampala');
  const [preferredCategory, setPreferredCategory] = useState(
    seekerProfile.preferredCategory || ''
  );
  const [headline, setHeadline] = useState(seekerProfile.headline);
  const [bio, setBio] = useState(seekerProfile.bio);
  const [infoErrors, setInfoErrors] = useState<Record<string, string>>({});

  // Step 2: Education form state
  const [eduInstitution, setEduInstitution] = useState('');
  const [eduQualification, setEduQualification] = useState('');
  const [eduCourse, setEduCourse] = useState('');
  const [eduStartYear, setEduStartYear] = useState('');
  const [eduCompletionYear, setEduCompletionYear] = useState('');
  const [eduCurrentlyStudying, setEduCurrentlyStudying] = useState(false);
  const [eduErrors, setEduErrors] = useState<Record<string, string>>({});

  // Step 3: Work Experience form state
  const [expTitle, setExpTitle] = useState('');
  const [expCompany, setExpCompany] = useState('');
  const [expEmploymentType, setExpEmploymentType] = useState('Full-time');
  const [expStartDate, setExpStartDate] = useState('');
  const [expEndDate, setExpEndDate] = useState('');
  const [expCurrentlyWorking, setExpCurrentlyWorking] = useState(false);
  const [expDescription, setExpDescription] = useState('');
  const [expErrors, setExpErrors] = useState<Record<string, string>>({});

  // Step 4: Skills form state
  const [newSkill, setNewSkill] = useState('');
  const [skillError, setSkillError] = useState('');
  const [yearsExpInput, setYearsExpInput] = useState<number>(seekerProfile.yearsExperience || 0);
  const [openRecruitersInput, setOpenRecruitersInput] = useState<boolean>(
    seekerProfile.openToRecruiters
  );

  // Hydrate from Supabase profile and restore per-user draft
  useEffect(() => {
    if (!seekerProfile.id) return;
    const savedDraft = readProfileDraft(seekerProfile.id);

    if (draftLoadedForRef.current !== seekerProfile.id) {
      draftLoadedForRef.current = seekerProfile.id;
      setFullName(savedDraft?.fullName ?? seekerProfile.fullName);
      setPhone(savedDraft?.phone ?? seekerProfile.phone);
      setLocation(savedDraft?.location ?? (seekerProfile.location || 'Kampala'));
      setPreferredCategory(
        savedDraft?.preferredCategory ?? (seekerProfile.preferredCategory || '')
      );
      setHeadline(savedDraft?.headline ?? seekerProfile.headline);
      setBio(savedDraft?.bio ?? seekerProfile.bio);

      if (savedDraft) {
        setProfileSubTab(savedDraft.activeStep || 'info');
        setEduInstitution(savedDraft.eduInstitution || '');
        setEduQualification(savedDraft.eduQualification || '');
        setEduCourse(savedDraft.eduCourse || '');
        setEduStartYear(savedDraft.eduStartYear || '');
        setEduCompletionYear(savedDraft.eduCompletionYear || '');
        setEduCurrentlyStudying(Boolean(savedDraft.eduCurrentlyStudying));
        setExpTitle(savedDraft.expTitle || '');
        setExpCompany(savedDraft.expCompany || '');
        setExpEmploymentType(savedDraft.expEmploymentType || 'Full-time');
        setExpStartDate(savedDraft.expStartDate || '');
        setExpEndDate(savedDraft.expEndDate || '');
        setExpCurrentlyWorking(Boolean(savedDraft.expCurrentlyWorking));
        setExpDescription(savedDraft.expDescription || '');
      }
    }

    setYearsExpInput(seekerProfile.yearsExperience || 0);
    setOpenRecruitersInput(seekerProfile.openToRecruiters);
  }, [
    seekerProfile.id,
    seekerProfile.fullName,
    seekerProfile.phone,
    seekerProfile.location,
    seekerProfile.preferredCategory,
    seekerProfile.headline,
    seekerProfile.bio,
    seekerProfile.yearsExperience,
    seekerProfile.openToRecruiters,
  ]);

  // Persist draft and active step on change so refreshing or going Back preserves inputs
  useEffect(() => {
    if (!seekerProfile.id || draftLoadedForRef.current !== seekerProfile.id) return;
    writeProfileDraft(seekerProfile.id, {
      activeStep: profileSubTab,
      fullName,
      phone,
      location,
      preferredCategory,
      headline,
      bio,
      eduInstitution,
      eduQualification,
      eduCourse,
      eduStartYear,
      eduCompletionYear,
      eduCurrentlyStudying,
      expTitle,
      expCompany,
      expEmploymentType,
      expStartDate,
      expEndDate,
      expCurrentlyWorking,
      expDescription,
    });
  }, [
    seekerProfile.id,
    profileSubTab,
    fullName,
    phone,
    location,
    preferredCategory,
    headline,
    bio,
    eduInstitution,
    eduQualification,
    eduCourse,
    eduStartYear,
    eduCompletionYear,
    eduCurrentlyStudying,
    expTitle,
    expCompany,
    expEmploymentType,
    expStartDate,
    expEndDate,
    expCurrentlyWorking,
    expDescription,
  ]);

  // Alert creation state
  const [alertTitle, setAlertTitle] = useState('');
  const [alertKeyword, setAlertKeyword] = useState('');
  const [alertLocation, setAlertLocation] = useState('Kampala');
  const [alertCategory, setAlertCategory] = useState<string>('');
  const [alertSubcategoryId, setAlertSubcategoryId] = useState<string>('');
  const [alertFrequency, setAlertFrequency] = useState<'Daily' | 'Weekly'>('Daily');

  const alertSubcategoryOptions = useMemo(() => {
    const selectedSectorNames = parseCategoryList(alertCategory);
    const selectedSectorIds = new Set(
      activeSectors
        .filter((s) => selectedSectorNames.includes(s.name))
        .map((s) => s.id)
    );
    const filtered =
      selectedSectorIds.size > 0
        ? activeSubcategories.filter((sub) => selectedSectorIds.has(sub.sectorId))
        : activeSubcategories;
    return filtered.map((sub) => ({
      value: sub.id,
      label: sub.name,
      meta: selectedSectorIds.size === 1 ? undefined : sectorNameById.get(sub.sectorId),
    }));
  }, [activeSectors, activeSubcategories, alertCategory, sectorNameById]);

  useEffect(() => {
    if (
      alertSubcategoryId &&
      !alertSubcategoryOptions.some((opt) => opt.value === alertSubcategoryId)
    ) {
      setAlertSubcategoryId('');
    }
  }, [alertSubcategoryId, alertSubcategoryOptions]);

  // Password settings form
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const completion = useMemo(() => calculateProfileCompletion(seekerProfile), [seekerProfile]);

  const suggestedSkills = useMemo(() => {
    const selectedCats = parseCategoryList(preferredCategory);
    if (selectedCats.length === 0) return SUGGESTED_SKILLS_BY_SECTOR.default;
    const merged = new Set<string>();
    for (const cat of selectedCats) {
      for (const skill of getSuggestedSkillsForSectorName(cat)) {
        merged.add(skill);
      }
    }
    return Array.from(merged);
  }, [preferredCategory]);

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
    const seekerCats = parseCategoryList(seekerProfile.preferredCategory);
    return approved
      .filter((j) => {
        const resolvedSectorName = resolveSectorForJob(j)?.name || j.category;
        return (
          seekerCats.includes(resolvedSectorName) ||
          seekerCats.includes(j.category) ||
          j.location === seekerProfile.location ||
          seekerProfile.skills.some(
            (s) =>
              j.title.toLowerCase().includes(s.toLowerCase()) ||
              j.summary.toLowerCase().includes(s.toLowerCase())
          )
        );
      })
      .slice(0, 4);
  }, [jobs, resolveSectorForJob, seekerProfile]);

  const navItems: DashboardNavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Profile & CV', icon: User },
    {
      id: 'recommended',
      label: 'Recommended Jobs',
      icon: Sparkles,
      badgeCount: recommendedJobs.length,
    },
    { id: 'saved', label: 'Saved Jobs', icon: Bookmark, badgeCount: savedJobs.length },
    {
      id: 'applications',
      label: 'My Applications',
      icon: Briefcase,
      badgeCount: myApplications.length,
    },
    {
      id: 'alerts',
      label: 'Job Alerts',
      icon: Sparkles,
      badgeCount: jobAlerts.filter((a) => a.active).length,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badgeCount: unreadNotificationsCount,
    },
    { id: 'support', label: 'Support', icon: Headphones },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  // =========================================================================
  // STEP 1: PERSONAL INFORMATION VALIDATION & SAVE
  // =========================================================================
  const validateInfoStep = (): boolean => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Full name is required.';
    if (phone.trim().length < 7) next.phone = 'Enter a valid phone number.';
    if (!location.trim()) next.location = 'Location is required.';
    if (headline.trim().length < 3) {
      next.headline = 'Add a professional headline (e.g. Senior Accountant).';
    }
    if (bio.trim().length < 15) {
      next.bio = 'Write a brief career summary (at least 15 characters).';
    }
    setInfoErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSaveInfoStep = async (afterSave: 'continue' | 'exit') => {
    if (!validateInfoStep()) {
      pushToast('Check required fields', 'Complete all required Personal Information fields.', 'error');
      return;
    }

    setSavingStep(true);
    try {
      const ok = await updateSeekerProfile(
        {
          fullName: fullName.trim(),
          phone: phone.trim(),
          location,
          preferredCategory,
          headline: headline.trim(),
          bio: bio.trim(),
        },
        { silentToast: true }
      );
      if (!ok) return;

      setProfileJustCompleted(false);
      pushToast(
        'Personal information saved',
        afterSave === 'continue' ? 'Moving to Education.' : 'Your draft progress is saved.'
      );
      if (afterSave === 'continue') {
        setProfileSubTab('education');
      } else {
        setActiveTab('overview');
      }
    } finally {
      setSavingStep(false);
    }
  };

  // =========================================================================
  // STEP 2: EDUCATION VALIDATION & SAVE
  // =========================================================================
  const hasEduDraftInput = Boolean(
    eduInstitution.trim() ||
      eduQualification.trim() ||
      eduCourse.trim() ||
      eduStartYear.trim() ||
      eduCompletionYear.trim()
  );

  const validateEduForm = (): boolean => {
    const next: Record<string, string> = {};
    if (eduInstitution.trim().length < 2) next.institution = 'Institution name is required.';
    if (eduQualification.trim().length < 2) {
      next.qualification = 'Qualification (e.g. Bachelor Degree, Diploma) is required.';
    }
    if (eduCourse.trim().length < 2) next.course = 'Course or field of study is required.';
    if (!/^\d{4}$/.test(eduStartYear.trim())) next.startYear = 'Enter a 4-digit start year.';
    if (!eduCurrentlyStudying && !/^\d{4}$/.test(eduCompletionYear.trim())) {
      next.completionYear = 'Enter a 4-digit completion year or check Currently studying.';
    }
    if (
      !eduCurrentlyStudying &&
      /^\d{4}$/.test(eduStartYear.trim()) &&
      /^\d{4}$/.test(eduCompletionYear.trim()) &&
      Number(eduCompletionYear.trim()) < Number(eduStartYear.trim())
    ) {
      next.completionYear = 'Completion year cannot be earlier than start year.';
    }
    setEduErrors(next);
    return Object.keys(next).length === 0;
  };

  const resetEduForm = () => {
    setEduInstitution('');
    setEduQualification('');
    setEduCourse('');
    setEduStartYear('');
    setEduCompletionYear('');
    setEduCurrentlyStudying(false);
    setEduErrors({});
  };

  const persistEducationDraft = async (): Promise<boolean> => {
    if (!validateEduForm()) return false;
    const degreeLabel = `${eduQualification.trim()} — ${eduCourse.trim()}`;
    const yearLabel = `${eduStartYear.trim()} – ${
      eduCurrentlyStudying ? 'Present' : eduCompletionYear.trim()
    }`;
    const ok = await addEducation(
      {
        degree: degreeLabel,
        institution: eduInstitution.trim(),
        year: yearLabel,
      },
      { silentToast: true }
    );
    if (ok) {
      resetEduForm();
    }
    return ok;
  };

  const handleSaveEducationStep = async (afterSave: 'add_more' | 'continue' | 'exit') => {
    setSavingStep(true);
    try {
      if (afterSave === 'add_more' || hasEduDraftInput) {
        const ok = await persistEducationDraft();
        if (!ok) {
          pushToast(
            'Check education details',
            'Complete all required Education fields before saving.',
            'error'
          );
          return;
        }
        if (afterSave === 'add_more') {
          pushToast('Education added', 'You can add another qualification or continue.');
          return;
        }
      } else if (seekerProfile.education.length === 0) {
        setEduErrors({
          institution: 'Add at least one education qualification to continue.',
        });
        pushToast(
          'Education required',
          'Add at least one education qualification before continuing.',
          'error'
        );
        return;
      }

      setProfileJustCompleted(false);
      pushToast(
        'Education saved',
        afterSave === 'continue' ? 'Moving to Work Experience.' : 'Your progress has been saved.'
      );
      if (afterSave === 'continue') {
        setProfileSubTab('experience');
      } else {
        setActiveTab('overview');
      }
    } finally {
      setSavingStep(false);
    }
  };

  // =========================================================================
  // STEP 3: WORK EXPERIENCE VALIDATION & SAVE
  // =========================================================================
  const hasExpDraftInput = Boolean(
    expTitle.trim() ||
      expCompany.trim() ||
      expStartDate.trim() ||
      expEndDate.trim() ||
      expDescription.trim()
  );

  const validateExpForm = (): boolean => {
    const next: Record<string, string> = {};
    if (expTitle.trim().length < 2) next.title = 'Job title is required.';
    if (expCompany.trim().length < 2) next.company = 'Company name is required.';
    if (!expEmploymentType.trim()) next.employmentType = 'Select employment type.';
    if (expStartDate.trim().length < 3) next.startDate = 'Start date is required (e.g. Jan 2022).';
    if (!expCurrentlyWorking && expEndDate.trim().length < 3) {
      next.endDate = 'End date is required or select Currently working here.';
    }
    if (expDescription.trim().length < 15) {
      next.description = 'Add a brief job description (at least 15 characters).';
    }
    setExpErrors(next);
    return Object.keys(next).length === 0;
  };

  const resetExpForm = () => {
    setExpTitle('');
    setExpCompany('');
    setExpEmploymentType('Full-time');
    setExpStartDate('');
    setExpEndDate('');
    setExpCurrentlyWorking(false);
    setExpDescription('');
    setExpErrors({});
  };

  const persistExperienceDraft = async (): Promise<boolean> => {
    if (!validateExpForm()) return false;
    const companyWithType = `${expCompany.trim()} (${expEmploymentType})`;
    const periodLabel = `${expStartDate.trim()} – ${
      expCurrentlyWorking ? 'Present' : expEndDate.trim()
    }`;
    const ok = await addExperience(
      {
        title: expTitle.trim(),
        company: companyWithType,
        period: periodLabel,
        summary: expDescription.trim(),
      },
      { silentToast: true }
    );
    if (ok) {
      resetExpForm();
    }
    return ok;
  };

  const handleSaveExperienceStep = async (afterSave: 'add_more' | 'continue' | 'exit') => {
    setSavingStep(true);
    try {
      if (afterSave === 'add_more' || hasExpDraftInput) {
        const ok = await persistExperienceDraft();
        if (!ok) {
          pushToast(
            'Check experience details',
            'Complete all required Work Experience fields before saving.',
            'error'
          );
          return;
        }
        if (afterSave === 'add_more') {
          pushToast('Work experience added', 'You can add another role or continue.');
          return;
        }
      } else if (seekerProfile.experience.length === 0) {
        setExpErrors({
          title: 'Add at least one work experience entry to continue.',
        });
        pushToast(
          'Work experience required',
          'Add at least one work experience entry before continuing.',
          'error'
        );
        return;
      }

      setProfileJustCompleted(false);
      pushToast(
        'Work experience saved',
        afterSave === 'continue' ? 'Moving to Skills.' : 'Your progress has been saved.'
      );
      if (afterSave === 'continue') {
        setProfileSubTab('skills');
      } else {
        setActiveTab('overview');
      }
    } finally {
      setSavingStep(false);
    }
  };

  // =========================================================================
  // STEP 4: SKILLS VALIDATION & COMPLETE PROFILE
  // =========================================================================
  const handleAddSkill = async (skillToAdd?: string) => {
    const cleaned = (skillToAdd ?? newSkill).trim();
    if (!cleaned) return;
    setSkillError('');

    if (seekerProfile.skills.some((s) => s.trim().toLowerCase() === cleaned.toLowerCase())) {
      setSkillError(`"${cleaned}" is already in your skills list.`);
      if (!skillToAdd) setNewSkill('');
      return;
    }

    const ok = await addSkill(cleaned);
    if (ok && !skillToAdd) {
      setNewSkill('');
    }
  };

  const handleRemoveSkill = async (skill: string) => {
    await removeSkill(skill);
  };

  const handleCompleteSkillsStep = async (afterSave: 'complete' | 'exit') => {
    if (afterSave === 'complete' && seekerProfile.skills.length === 0) {
      setSkillError('Add at least one skill before completing your profile.');
      pushToast('Skills required', 'Add at least one skill to complete your profile.', 'error');
      return;
    }

    setSavingStep(true);
    try {
      const ok = await updateSeekerProfile(
        {
          yearsExperience: Math.max(0, yearsExpInput),
          openToRecruiters: openRecruitersInput,
        },
        { silentToast: true }
      );
      if (!ok) return;

      if (afterSave === 'exit') {
        pushToast('Progress saved', 'Skills preferences saved.');
        setActiveTab('overview');
        return;
      }

      if (
        completion.sections.info &&
        completion.sections.education &&
        completion.sections.experience &&
        seekerProfile.skills.length > 0
      ) {
        setProfileJustCompleted(true);
        pushToast('Profile completed', 'Your candidate profile is ready for Ugandan employers.');
      } else {
        const firstIncomplete: ProfileStepId = !completion.sections.info
          ? 'info'
          : !completion.sections.education
            ? 'education'
            : 'experience';
        pushToast(
          'Skills saved',
          'Complete the remaining required section to finish your profile.',
          'info'
        );
        setProfileSubTab(firstIncomplete);
      }
    } finally {
      setSavingStep(false);
    }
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
    const selectedSectorNames = parseCategoryList(alertCategory);
    const chosenSub = alertSubcategoryId
      ? activeSubcategories.find((sub) => sub.id === alertSubcategoryId)
      : undefined;
    const matchedSector =
      selectedSectorNames.length === 1
        ? activeSectors.find((s) => s.name === selectedSectorNames[0])
        : chosenSub
          ? activeSectors.find((s) => s.id === chosenSub.sectorId)
          : undefined;
    await createJobAlert({
      title: alertTitle.trim(),
      keyword: alertKeyword.trim(),
      location: alertLocation,
      category: alertCategory || matchedSector?.name || '',
      sectorId: matchedSector?.id,
      subcategoryId: chosenSub?.id,
      frequency: alertFrequency,
      active: true,
    });
    setAlertTitle('');
    setAlertKeyword('');
    setAlertSubcategoryId('');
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

  const currentStepMeta = PROFILE_STEPS.find((s) => s.id === profileSubTab) || PROFILE_STEPS[0];

  const completedSectionFlags: Record<ProfileStepId, boolean> = {
    info: completion.sections.info,
    education: completion.sections.education,
    experience: completion.sections.experience,
    skills: completion.sections.skills,
  };

  const completedStepCount = Object.values(completedSectionFlags).filter(Boolean).length;

  return (
    <DashboardShell
      roleLabel="Job Seeker"
      userName={seekerProfile.fullName}
      userSubtitle={seekerProfile.location}
      avatarUrl={seekerProfile.avatarUrl}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      mobileNavActive={
        activeTab === 'applications'
          ? 'applications'
          : activeTab === 'saved'
            ? 'wishlist'
            : 'profile'
      }
      primaryAction={
        <button
          type="button"
          onClick={() => navigate('/jobs')}
          className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-[#047857] hover:bg-[#036348] text-white text-[11px] sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-[38px]"
        >
          Find Jobs
        </button>
      }
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Profile Completion Indicator */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="type-card-title text-lg text-[#102A43]">
                  Profile Completion
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Complete all four profile sections to unlock faster recruiter shortlisting.
                </p>
              </div>
              <div className="sm:text-right">
                <span className="text-2xl font-semibold text-[#047857] tabular-nums">
                  {completion.percent}%
                </span>
              </div>
            </div>

            <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#047857] rounded-full transition-all duration-300"
                style={{ width: `${completion.percent}%` }}
              />
            </div>

            {!completion.requiredSectionsComplete || completion.missingItems.length > 0 ? (
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
                <span>
                  Next step: {completion.missingItems[0] || 'Complete required profile steps'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextStep: ProfileStepId = !completion.sections.info
                      ? 'info'
                      : !completion.sections.education
                        ? 'education'
                        : !completion.sections.experience
                          ? 'experience'
                          : 'skills';
                    setProfileSubTab(nextStep);
                    setActiveTab('profile');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline text-left"
                >
                  Continue Profile Setup →
                </button>
              </div>
            ) : (
              <p className="mt-3 text-xs font-medium text-[#047857] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Your candidate profile and CV are 100% ready for recruiters.
              </p>
            )}
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
              <p className="text-xs text-slate-500">Applications Sent</p>
              <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                {myApplications.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
              <p className="text-xs text-slate-500">Shortlisted / Interview</p>
              <p className="text-2xl font-semibold text-[#047857] tabular-nums mt-1">
                {
                  myApplications.filter(
                    (a) => a.status === 'shortlisted' || a.status === 'interview'
                  ).length
                }
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
              <p className="text-xs text-slate-500">Saved Vacancies</p>
              <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                {savedJobs.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
              <p className="text-xs text-slate-500">Active Job Alerts</p>
              <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                {jobAlerts.filter((a) => a.active).length}
              </p>
            </div>
          </div>

          {/* Recent Applications + Recommended Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 min-w-0 bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#102A43]">
                  Recent Application Status
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('applications')}
                  className="text-xs font-semibold text-[#047857] hover:underline"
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
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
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

            <div className="lg:col-span-5 min-w-0 bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-[#102A43]">CV on File</h2>
                <button
                  type="button"
                  onClick={() => {
                    setProfileSubTab('info');
                    setActiveTab('profile');
                  }}
                  className="text-xs font-semibold text-[#047857] hover:underline"
                >
                  Manage CV
                </button>
              </div>

              {seekerProfile.cvFileName ? (
                <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 flex items-start gap-3">
                  <FileText className="w-5 h-5 text-[#047857] shrink-0 mt-0.5" />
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
                  {seekerProfile.skills.length > 0
                    ? seekerProfile.skills.join(' · ')
                    : 'No skills added yet'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="space-y-5">
          {/* Guided Setup Progress Header */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="type-eyebrow text-[#047857]">
                  Step {currentStepMeta.stepNum} of 4 · {currentStepMeta.title}
                </p>
                <h2 className="type-card-title text-lg text-[#102A43] mt-0.5">
                  Candidate Profile Setup
                </h2>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-medium">
                <span className="text-slate-500 tabular-nums">
                  {completedStepCount} of 4 sections completed
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#EAF8F2] text-[#047857] font-semibold tabular-nums">
                  {Math.round((completedStepCount / 4) * 100)}%
                </span>
              </div>
            </div>

            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#047857] rounded-full transition-all duration-300"
                style={{ width: `${Math.max(8, Math.round((completedStepCount / 4) * 100))}%` }}
              />
            </div>

            {/* Horizontal Four-Tab Profile Stepper (Icons above Labels, Dark Container) */}
            <div
              role="tablist"
              aria-label="Profile setup steps"
              className="bg-[#111827] p-1.5 rounded-xl grid grid-cols-4 gap-1"
            >
              {PROFILE_STEPS.map((step) => {
                const Icon = step.icon;
                const isSelected = profileSubTab === step.id;
                const isDone = completedSectionFlags[step.id];

                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setProfileJustCompleted(false);
                      setProfileSubTab(step.id);
                    }}
                    className={`relative flex flex-col items-center justify-center gap-1 min-h-[54px] py-2 px-1 sm:px-1.5 rounded-lg text-[10px] sm:text-xs font-semibold transition-colors duration-150 min-w-0 ${
                      isSelected
                        ? 'bg-[#2563EB] text-white shadow-sm'
                        : isDone
                          ? 'text-[#00E879] hover:bg-white/5'
                          : 'text-[#9CA3AF] hover:text-slate-200'
                    }`}
                  >
                    <div className="relative">
                      <Icon className="w-4 h-4 shrink-0" />
                      {isDone && (
                        <>
                          <span
                            aria-hidden="true"
                            className={`absolute -top-1.5 -right-2.5 w-3.5 h-3.5 rounded-full flex items-center justify-center ${
                              isSelected ? 'bg-[#00E879] text-[#00182D]' : 'bg-[#047857] text-white'
                            }`}
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                          <span className="sr-only"> (completed)</span>
                        </>
                      )}
                    </div>
                    <span className="whitespace-nowrap truncate max-w-full">
                      {step.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Completion Confirmation Banner */}
          {profileJustCompleted && completion.requiredSectionsComplete && (
            <div className="bg-[#EAF8F2] border border-[#047857]/40 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#047857] shrink-0 mt-0.5" />
                <div>
                  <h3 className="type-card-title text-base text-[#00182D]">
                    Profile Completed
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                    All four sections are saved in your {BRAND.name} profile. Employers can now
                    review your qualifications and match you to open vacancies.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('recommended')}
                  className="px-4 py-2.5 rounded-lg bg-[#00182D] text-white text-xs font-semibold min-h-[42px]"
                >
                  View Recommended Jobs
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-[#00182D] text-xs font-semibold min-h-[42px]"
                >
                  Go to Overview
                </button>
              </div>
            </div>
          )}

          {/* STEP 1: PERSONAL INFORMATION */}
          {profileSubTab === 'info' && (
            <div className="space-y-5">
              {/* Optional Photo + CV Upload Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {seekerProfile.avatarUrl ? (
                      <img
                        src={seekerProfile.avatarUrl}
                        alt={seekerProfile.fullName}
                        className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[#102A43] text-white font-bold text-base flex items-center justify-center shrink-0">
                        {(fullName || 'J')[0]}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[#102A43]">
                        Profile Photo <span className="text-slate-400 font-normal">(Optional)</span>
                      </h3>
                      <p className="text-xs text-slate-500 truncate">PNG, JPG, WebP under 3 MB</p>
                    </div>
                  </div>
                  <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#102A43] shrink-0 min-h-[40px]">
                    <Camera className="w-3.5 h-3.5" />
                    {uploadingAvatar
                      ? 'Uploading...'
                      : seekerProfile.avatarUrl
                        ? 'Change'
                        : 'Upload'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#EAF8F2] flex items-center justify-center text-[#047857] shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[#102A43]">
                        CV / Resume <span className="text-slate-400 font-normal">(Optional here)</span>
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        {seekerProfile.cvFileName || 'PDF, DOC, DOCX under 5 MB'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-xs font-semibold min-h-[40px]">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingCv ? 'Uploading...' : seekerProfile.cvFileName ? 'Replace' : 'Upload CV'}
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
                        className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:text-red-600 min-h-[40px]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Personal Info Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSaveInfoStep('continue');
                }}
                className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5"
                noValidate
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                  <div>
                    <h3 className="type-card-title text-base sm:text-lg text-[#102A43]">
                      1. Personal Information
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Fields marked <span className="text-red-600 font-semibold">*</span> are
                      required to advance to Education.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="seeker-fullname"
                      className="block type-label text-slate-700 mb-1"
                    >
                      Full Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="seeker-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setInfoErrors((prev) => ({ ...prev, fullName: '' }));
                      }}
                      placeholder="e.g. Catherine Namono"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    {infoErrors.fullName && (
                      <p className="text-xs text-red-600 mt-1">{infoErrors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="seeker-phone"
                      className="block type-label text-slate-700 mb-1"
                    >
                      Phone Number <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="seeker-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setInfoErrors((prev) => ({ ...prev, phone: '' }));
                      }}
                      placeholder="+256 772 000 000"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    {infoErrors.phone && (
                      <p className="text-xs text-red-600 mt-1">{infoErrors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="seeker-location"
                      className="block type-label text-slate-700 mb-1"
                    >
                      Location <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="seeker-location"
                      value={location}
                      onChange={(e) => {
                        setLocation(e.target.value);
                        setInfoErrors((prev) => ({ ...prev, location: '' }));
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#047857] focus:outline-none"
                    >
                      {UGANDA_LOCATIONS.filter((l) => l !== 'All Locations').map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                    {infoErrors.location && (
                      <p className="text-xs text-red-600 mt-1">{infoErrors.location}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="seeker-sector"
                      className="block type-label text-slate-700 mb-1"
                    >
                      Preferred Job Categories{' '}
                      <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <JobCategoryDropdown
                      id="seeker-sector"
                      options={sectorNames}
                      selected={parseCategoryList(preferredCategory)}
                      onChange={(next) => setPreferredCategory(serializeCategoryList(next))}
                      searchPlaceholder="Search sectors..."
                      ariaLabel="Preferred job categories"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="seeker-headline"
                    className="block type-label text-slate-700 mb-1"
                  >
                    Professional Headline <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="seeker-headline"
                    type="text"
                    value={headline}
                    onChange={(e) => {
                      setHeadline(e.target.value);
                      setInfoErrors((prev) => ({ ...prev, headline: '' }));
                    }}
                    placeholder="e.g. Chartered Accountant & Financial Analyst"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                  />
                  {infoErrors.headline && (
                    <p className="text-xs text-red-600 mt-1">{infoErrors.headline}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="seeker-bio"
                    className="block type-label text-slate-700 mb-1"
                  >
                    Career Summary / Bio <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="seeker-bio"
                    rows={4}
                    value={bio}
                    onChange={(e) => {
                      setBio(e.target.value);
                      setInfoErrors((prev) => ({ ...prev, bio: '' }));
                    }}
                    placeholder="Summarize your core strengths, professional focus, and career goals..."
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                  />
                  {infoErrors.bio && <p className="text-xs text-red-600 mt-1">{infoErrors.bio}</p>}
                </div>

                {/* Step 1 Controls */}
                <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={() => void handleSaveInfoStep('exit')}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 min-h-[44px]"
                  >
                    Save & Exit
                  </button>
                  <button
                    type="submit"
                    disabled={savingStep}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
                  >
                    <span>{savingStep ? 'Saving...' : 'Save & Continue'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 2: EDUCATION */}
          {profileSubTab === 'education' && (
            <div className="space-y-5">
              {/* Saved Education Records */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#102A43]">
                    Saved Education Qualifications ({seekerProfile.education.length})
                  </h3>
                </div>
                {seekerProfile.education.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No education entries saved yet. Add your qualification below to proceed.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {seekerProfile.education.map((edu) => (
                      <div key={edu.id} className="py-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#102A43] break-words">
                            {edu.degree}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 break-words">
                            {edu.institution} · <span className="font-mono">{edu.year}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void deleteEducation(edu.id)}
                          aria-label={`Remove ${edu.degree}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Education Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSaveEducationStep('continue');
                }}
                className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4"
                noValidate
              >
                <div className="border-b border-slate-100 pb-3.5">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#102A43]">
                    2. Add Education
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {seekerProfile.education.length > 0
                      ? 'Add another qualification or click Save & Continue to move to Work Experience.'
                      : 'Enter your academic qualification to continue.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="edu-institution"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Institution <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="edu-institution"
                      type="text"
                      value={eduInstitution}
                      onChange={(e) => {
                        setEduInstitution(e.target.value);
                        setEduErrors((prev) => ({ ...prev, institution: '' }));
                      }}
                      placeholder="e.g. Makerere University Business School"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    {eduErrors.institution && (
                      <p className="text-xs text-red-600 mt-1">{eduErrors.institution}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="edu-qualification"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Qualification (Degree / Certificate) <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="edu-qualification"
                      type="text"
                      value={eduQualification}
                      onChange={(e) => {
                        setEduQualification(e.target.value);
                        setEduErrors((prev) => ({ ...prev, qualification: '' }));
                      }}
                      placeholder="e.g. Bachelor of Science"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    {eduErrors.qualification && (
                      <p className="text-xs text-red-600 mt-1">{eduErrors.qualification}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="edu-course"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Course or Field of Study <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="edu-course"
                      type="text"
                      value={eduCourse}
                      onChange={(e) => {
                        setEduCourse(e.target.value);
                        setEduErrors((prev) => ({ ...prev, course: '' }));
                      }}
                      placeholder="e.g. Computer Science"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    {eduErrors.course && (
                      <p className="text-xs text-red-600 mt-1">{eduErrors.course}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="edu-start-year"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Start Year <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="edu-start-year"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={eduStartYear}
                      onChange={(e) => {
                        setEduStartYear(e.target.value);
                        setEduErrors((prev) => ({ ...prev, startYear: '' }));
                      }}
                      placeholder="e.g. 2020"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#047857] focus:outline-none"
                    />
                    {eduErrors.startYear && (
                      <p className="text-xs text-red-600 mt-1">{eduErrors.startYear}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="edu-end-year"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Completion Year {!eduCurrentlyStudying && <span className="text-red-600">*</span>}
                    </label>
                    <input
                      id="edu-end-year"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      disabled={eduCurrentlyStudying}
                      value={eduCurrentlyStudying ? 'Present' : eduCompletionYear}
                      onChange={(e) => {
                        setEduCompletionYear(e.target.value);
                        setEduErrors((prev) => ({ ...prev, completionYear: '' }));
                      }}
                      placeholder="e.g. 2024"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono disabled:bg-slate-100 disabled:text-slate-500 focus:border-[#047857] focus:outline-none"
                    />
                    {eduErrors.completionYear && (
                      <p className="text-xs text-red-600 mt-1">{eduErrors.completionYear}</p>
                    )}
                  </div>
                </div>

                <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#102A43] cursor-pointer py-1">
                  <input
                    type="checkbox"
                    checked={eduCurrentlyStudying}
                    onChange={(e) => {
                      setEduCurrentlyStudying(e.target.checked);
                      setEduErrors((prev) => ({ ...prev, completionYear: '' }));
                    }}
                    className="w-4 h-4 accent-[#047857] rounded"
                  />
                  Currently studying here
                </label>

                {hasEduDraftInput && (
                  <div>
                    <button
                      type="button"
                      disabled={savingStep}
                      onClick={() => void handleSaveEducationStep('add_more')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Save entry & add another qualification
                    </button>
                  </div>
                )}

                {/* Step 2 Controls */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={savingStep}
                      onClick={() => setProfileSubTab('info')}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#102A43] min-h-[44px]"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={savingStep}
                      onClick={() => void handleSaveEducationStep('exit')}
                      className="px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 min-h-[44px]"
                    >
                      Save & Exit
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={savingStep}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
                  >
                    <span>{savingStep ? 'Saving...' : 'Save & Continue'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 3: WORK EXPERIENCE */}
          {profileSubTab === 'experience' && (
            <div className="space-y-5">
              {/* Saved Experience Records */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#102A43]">
                  Saved Work Experience ({seekerProfile.experience.length})
                </h3>
                {seekerProfile.experience.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No work experience saved yet. Add your role or internship below to proceed.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {seekerProfile.experience.map((exp) => (
                      <div key={exp.id} className="py-4 flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-bold text-[#102A43] break-words">
                            {exp.title}
                          </p>
                          <p className="text-xs font-medium text-slate-600 break-words">
                            {exp.company} · <span className="font-mono">{exp.period}</span>
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed break-words">
                            {exp.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void deleteExperience(exp.id)}
                          aria-label={`Remove ${exp.title}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Experience Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSaveExperienceStep('continue');
                }}
                className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4"
                noValidate
              >
                <div className="border-b border-slate-100 pb-3.5">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#102A43]">
                    3. Add Work Experience
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {seekerProfile.experience.length > 0
                      ? 'Add another role or click Save & Continue to move to Skills.'
                      : 'Enter your recent job, contract, or internship experience.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="exp-title"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Job Title <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="exp-title"
                      type="text"
                      value={expTitle}
                      onChange={(e) => {
                        setExpTitle(e.target.value);
                        setExpErrors((prev) => ({ ...prev, title: '' }));
                      }}
                      placeholder="e.g. Operations Analyst"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    {expErrors.title && (
                      <p className="text-xs text-red-600 mt-1">{expErrors.title}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="exp-company"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Company <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="exp-company"
                      type="text"
                      value={expCompany}
                      onChange={(e) => {
                        setExpCompany(e.target.value);
                        setExpErrors((prev) => ({ ...prev, company: '' }));
                      }}
                      placeholder="e.g. Tugende Uganda"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    {expErrors.company && (
                      <p className="text-xs text-red-600 mt-1">{expErrors.company}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="exp-type"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Employment Type <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="exp-type"
                      value={expEmploymentType}
                      onChange={(e) => {
                        setExpEmploymentType(e.target.value);
                        setExpErrors((prev) => ({ ...prev, employmentType: '' }));
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#047857] focus:outline-none"
                    >
                      {EMPLOYMENT_TYPE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="exp-start"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Start Date <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="exp-start"
                      type="text"
                      value={expStartDate}
                      onChange={(e) => {
                        setExpStartDate(e.target.value);
                        setExpErrors((prev) => ({ ...prev, startDate: '' }));
                      }}
                      placeholder="e.g. Jan 2022"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    {expErrors.startDate && (
                      <p className="text-xs text-red-600 mt-1">{expErrors.startDate}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="exp-end"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      End Date {!expCurrentlyWorking && <span className="text-red-600">*</span>}
                    </label>
                    <input
                      id="exp-end"
                      type="text"
                      disabled={expCurrentlyWorking}
                      value={expCurrentlyWorking ? 'Present' : expEndDate}
                      onChange={(e) => {
                        setExpEndDate(e.target.value);
                        setExpErrors((prev) => ({ ...prev, endDate: '' }));
                      }}
                      placeholder="e.g. Nov 2024"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-100 disabled:text-slate-500 focus:border-[#047857] focus:outline-none"
                    />
                    {expErrors.endDate && (
                      <p className="text-xs text-red-600 mt-1">{expErrors.endDate}</p>
                    )}
                  </div>

                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#102A43] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={expCurrentlyWorking}
                        onChange={(e) => {
                          setExpCurrentlyWorking(e.target.checked);
                          setExpErrors((prev) => ({ ...prev, endDate: '' }));
                        }}
                        className="w-4 h-4 accent-[#047857] rounded"
                      />
                      Currently working here
                    </label>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="exp-desc"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Job Description <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="exp-desc"
                      rows={3}
                      value={expDescription}
                      onChange={(e) => {
                        setExpDescription(e.target.value);
                        setExpErrors((prev) => ({ ...prev, description: '' }));
                      }}
                      placeholder="Describe key responsibilities and measurable impact in this role..."
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    {expErrors.description && (
                      <p className="text-xs text-red-600 mt-1">{expErrors.description}</p>
                    )}
                  </div>
                </div>

                {hasExpDraftInput && (
                  <div>
                    <button
                      type="button"
                      disabled={savingStep}
                      onClick={() => void handleSaveExperienceStep('add_more')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Save entry & add another experience
                    </button>
                  </div>
                )}

                {/* Step 3 Controls */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={savingStep}
                      onClick={() => setProfileSubTab('education')}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#102A43] min-h-[44px]"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={savingStep}
                      onClick={() => void handleSaveExperienceStep('exit')}
                      className="px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 min-h-[44px]"
                    >
                      Save & Exit
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={savingStep}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
                  >
                    <span>{savingStep ? 'Saving...' : 'Save & Continue'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 4: SKILLS */}
          {profileSubTab === 'skills' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
              <div className="border-b border-slate-100 pb-3.5">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#102A43]">
                  4. Skills & Expertise <span className="text-red-600">*</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Add at least one core skill so verified Ugandan employers can match you with
                  relevant vacancies.
                </p>
              </div>

              {/* Active Skills List */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Selected Skills ({seekerProfile.skills.length})
                </p>
                {seekerProfile.skills.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No skills added yet. Enter a skill below or tap a suggested skill.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {seekerProfile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF8F2] border border-[#047857]/30 text-xs font-semibold text-[#00182D]"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => void handleRemoveSkill(skill)}
                          aria-label={`Remove ${skill}`}
                          className="text-slate-500 hover:text-red-600 p-0.5"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Manual Skill Input */}
              <div className="flex flex-col sm:flex-row gap-2 max-w-lg">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => {
                    setNewSkill(e.target.value);
                    setSkillError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAddSkill();
                    }
                  }}
                  placeholder="Add skill (e.g. Financial Modeling)"
                  className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => void handleAddSkill()}
                  className="px-5 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-sm font-semibold min-h-[44px] whitespace-nowrap"
                >
                  Add Skill
                </button>
              </div>
              {skillError && (
                <p className="text-xs font-medium text-red-600" role="alert">
                  {skillError}
                </p>
              )}

              {/* Suggested Skills */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Suggested Skills for {preferredCategory || 'Your Profile'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {suggestedSkills.map((suggested) => {
                    const alreadyAdded = seekerProfile.skills.some(
                      (s) => s.trim().toLowerCase() === suggested.toLowerCase()
                    );
                    return (
                      <button
                        key={suggested}
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => void handleAddSkill(suggested)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors min-h-[36px] ${
                          alreadyAdded
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-default'
                            : 'bg-white border-slate-300 text-[#00182D] hover:border-[#047857] hover:bg-[#EAF8F2]'
                        }`}
                      >
                        {alreadyAdded ? (
                          <Check className="w-3 h-3 text-[#047857]" />
                        ) : (
                          <Plus className="w-3 h-3 text-[#047857]" />
                        )}
                        {suggested}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="skills-years"
                    className="block text-xs font-semibold text-slate-600 mb-1"
                  >
                    Years of Experience <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    id="skills-years"
                    type="number"
                    min={0}
                    max={45}
                    value={yearsExpInput}
                    onChange={(e) => setYearsExpInput(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200 cursor-pointer min-h-[44px]">
                  <span className="text-xs font-semibold text-[#102A43]">
                    Visible to Verified Recruiters
                  </span>
                  <input
                    type="checkbox"
                    checked={openRecruitersInput}
                    onChange={(e) => setOpenRecruitersInput(e.target.checked)}
                    className="w-4 h-4 accent-[#047857]"
                  />
                </label>
              </div>

              {/* Step 4 Controls */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={() => setProfileSubTab('experience')}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#102A43] min-h-[44px]"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={() => void handleCompleteSkillsStep('exit')}
                    className="px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 min-h-[44px]"
                  >
                    Save & Exit
                  </button>
                </div>

                <button
                  type="button"
                  disabled={savingStep}
                  onClick={() => void handleCompleteSkillsStep('complete')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{savingStep ? 'Saving...' : 'Save & Complete Profile'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'recommended' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102A43]">
                Recommended for {seekerProfile.preferredCategory || 'Your Profile'}
              </h2>
              <p className="text-sm text-slate-600">
                Matched using your skills, preferred industry, and Ugandan location.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="text-xs font-semibold text-[#047857] hover:underline shrink-0 self-start sm:self-center min-h-[36px] inline-flex items-center"
            >
              Browse All Jobs →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {recommendedJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                company={companies.find((c) => c.id === job.companyId)}
                onApplyClick={(target) => setApplyingJob(target)}
              />
            ))}
          </div>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {savedJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  company={companies.find((c) => c.id === job.companyId)}
                  onApplyClick={(target) => setApplyingJob(target)}
                />
              ))}
            </div>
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
                className="mt-4 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold"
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
              const canWithdraw =
                app.status === 'submitted' || app.status === 'under_review';
              const isConfirmingWithdraw = confirmWithdrawId === app.id;

              return (
                <div
                  key={app.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <CompanyLogo
                        logoKey={company?.logoKey || 'generic'}
                        logoUrl={company?.logoUrl}
                        name={company?.name || 'Employer'}
                        brandColor={company?.brandColor}
                        size="md"
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => job && navigate(`/jobs/${job.id}`)}
                          className="font-display text-base sm:text-lg font-bold text-[#102A43] hover:text-[#047857] text-left break-words"
                        >
                          {job?.title || 'Job Vacancy'}
                        </button>
                        <p className="text-xs text-slate-600 mt-0.5 break-words">
                          {company?.name} · {job?.location} · Applied{' '}
                          <span className="font-mono tabular-nums">{app.appliedAt}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-1 break-words">
                          CV Submitted: <span className="font-medium">{app.cvFileName}</span>
                          {app.applicationReference && (
                            <>
                              {' '}
                              · Ref:{' '}
                              <span className="font-mono text-[#102A43]">
                                {app.applicationReference}
                              </span>
                            </>
                          )}
                        </p>
                        {app.applicantConfirmationSent && (
                          <p className="text-[11px] text-[#047857] mt-1 font-medium">
                            Confirmation email sent
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${meta.bgClass} ${meta.textClass}`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {meta.label}
                      </span>

                      {canWithdraw && !isConfirmingWithdraw && (
                        <button
                          type="button"
                          onClick={() => setConfirmWithdrawId(app.id)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50 min-h-[36px]"
                        >
                          Withdraw
                        </button>
                      )}
                    </div>
                  </div>

                  {isConfirmingWithdraw && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-red-800 font-medium">
                        Withdraw your application for {job?.title}? The employer will be notified.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={withdrawingId === app.id}
                          onClick={() => setConfirmWithdrawId(null)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 min-h-[36px]"
                        >
                          Keep Application
                        </button>
                        <button
                          type="button"
                          disabled={withdrawingId === app.id}
                          onClick={async () => {
                            setWithdrawingId(app.id);
                            try {
                              const ok = await withdrawApplication(app.id);
                              if (ok) setConfirmWithdrawId(null);
                            } finally {
                              setWithdrawingId(null);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold min-h-[36px] disabled:opacity-60"
                        >
                          {withdrawingId === app.id ? 'Withdrawing...' : 'Confirm Withdraw'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Application Status Tracking Bar */}
                  {app.status === 'withdrawn' ? (
                    <p className="text-xs text-slate-500 pt-1">
                      Application withdrawn{app.withdrawnAt ? ` on ${app.withdrawnAt}` : ''}.
                    </p>
                  ) : (
                    app.status !== 'rejected' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                        {stages.map((stage, idx) => {
                          const active = meta.step >= idx + 1;
                          return (
                            <div key={stage} className="space-y-1.5">
                              <div
                                className={`h-1.5 rounded-full ${
                                  active ? 'bg-[#047857]' : 'bg-slate-200'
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
                    )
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
            className="lg:col-span-5 min-w-0 bg-white rounded-xl border border-slate-200 p-4 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#102A43] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#047857]" />
              Create Job Alert
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Alert Name</label>
              <input
                type="text"
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                placeholder="e.g. Kampala Banking Roles"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#047857] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Keyword</label>
              <input
                type="text"
                value={alertKeyword}
                onChange={(e) => setAlertKeyword(e.target.value)}
                placeholder="e.g. Credit Analyst, React"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#047857] focus:outline-none"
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
              <label
                htmlFor="alert-categories"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Employment Sectors
              </label>
              <JobCategoryDropdown
                id="alert-categories"
                options={sectorNames}
                selected={parseCategoryList(alertCategory)}
                onChange={(next) => setAlertCategory(serializeCategoryList(next))}
                placeholderEmpty="All Employment Sectors"
                searchPlaceholder="Search sectors..."
                ariaLabel="Alert employment sectors"
              />
            </div>
            <div>
              <label
                htmlFor="alert-subcategory"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Subcategory <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <SearchableCombobox
                id="alert-subcategory"
                options={alertSubcategoryOptions}
                value={alertSubcategoryId}
                onChange={setAlertSubcategoryId}
                allOptionLabel="All Subcategories"
                placeholder="All Subcategories"
                searchPlaceholder="Search subcategories..."
                emptyMessage="No matching subcategories"
                clearable
                ariaLabel="Alert subcategory"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] text-white text-sm font-semibold"
            >
              Save Job Alert
            </button>
          </form>

          <div className="lg:col-span-7 min-w-0 space-y-3">
            {jobAlerts.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
                No job alerts configured yet.
              </div>
            ) : (
              jobAlerts.map((alert) => {
                const subName = alert.subcategoryId
                  ? activeSubcategories.find((s) => s.id === alert.subcategoryId)?.name
                  : undefined;
                return (
                  <div
                    key={alert.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-[#102A43] break-words">
                        {alert.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 break-words">
                        {alert.keyword} · {alert.location}
                        {alert.category ? ` · ${alert.category}` : ''}
                        {subName ? ` (${subName})` : ''} · {alert.frequency} digest
                      </p>
                    </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleJobAlert(alert.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        alert.active
                          ? 'border-[#047857] bg-[#EAF8F2] text-[#047857]'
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
                );
              })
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
                className="w-4 h-4 accent-[#047857]"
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
                className="w-4 h-4 accent-[#047857]"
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
                className="w-4 h-4 accent-[#047857]"
              />
            </label>
          </div>

          <form
            onSubmit={handlePasswordUpdate}
            className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
          >
            <h2 className="type-card-title text-lg text-[#102A43]">Update Password</h2>
            <div>
              <label className="block type-label text-slate-600 mb-1">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#102A43]"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block type-label text-slate-600 mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((p) => !p)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#102A43]"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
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

      {activeTab === 'support' && <UserSupportPanel />}

      {activeTab === 'notifications' && <NotificationsPanel />}

      <ApplyModal
        job={applyingJob}
        company={companies.find((c) => c.id === applyingJob?.companyId)}
        onClose={() => setApplyingJob(null)}
      />
    </DashboardShell>
  );
};
