import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccountStatus,
  AppNotification,
  ApplicationStatus,
  BillingInvoice,
  Company,
  EducationItem,
  EmployerSubscription,
  EmploymentType,
  ExperienceItem,
  JobAlert,
  JobApplication,
  JobApprovalStatus,
  JobListing,
  ReportedJob,
  SeekerProfile,
  SubscriptionPlanTier,
  UserProfile,
  VerificationStatus,
} from '../types/database';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  AuthActionResult,
  SupabaseProfileRow,
  authService,
  mapProfileRowToSeeker,
  mapProfileRowToUser,
} from '../services/authService';
import { supabaseDataService } from '../services/supabaseDataService';
import {
  MAX_VISIBLE_TOASTS,
  TOAST_DURATIONS_MS,
  ToastMessage,
  ToastOptions,
  ToastTone,
} from '../services/toastConfig';
import { BRAND, getRouteSeoMeta } from '../config/brand';

export type { ToastMessage, ToastOptions, ToastTone };
export { MAX_VISIBLE_TOASTS, TOAST_DURATIONS_MS };

export interface SearchQueryParams {
  keyword?: string;
  location?: string;
  category?: string;
}

const EMPTY_SEEKER_PROFILE: SeekerProfile = {
  id: '',
  email: '',
  fullName: '',
  phone: '',
  role: 'job_seeker',
  status: 'active',
  location: 'Kampala',
  createdAt: '',
  headline: '',
  bio: '',
  preferredCategory: 'Engineering & IT',
  skills: [],
  yearsExperience: 0,
  openToRecruiters: true,
  experience: [],
  education: [],
  emailAlertsEnabled: true,
  weeklyDigestEnabled: false,
};

interface AppContextValue {
  currentPath: string;
  navigate: (path: string) => void;
  searchIntent: SearchQueryParams;
  setSearchIntent: (params: SearchQueryParams) => void;

  // Auth & Session State
  supabaseConfigured: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  dataError: string | null;
  passwordRecoveryMode: boolean;
  currentUser: UserProfile | null;
  activeCompany: Company | null;
  adminVerified: boolean;
  intendedAuthRole: 'job_seeker' | 'employer' | null;
  setIntendedAuthRole: (role: 'job_seeker' | 'employer' | null) => void;

  login: (email: string, password: string) => Promise<AuthActionResult>;
  registerSeeker: (payload: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    preferredCategory: string;
    password: string;
  }) => Promise<AuthActionResult>;
  registerEmployer: (payload: {
    companyName: string;
    ursbNumber: string;
    industry: string;
    contactName: string;
    email: string;
    phone: string;
    location: string;
    password: string;
  }) => Promise<AuthActionResult>;
  resendVerification: (email: string) => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  completePasswordReset: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;

  // Domain State
  companies: Company[];
  jobs: JobListing[];
  users: UserProfile[];
  seekerProfile: SeekerProfile;
  applications: JobApplication[];
  savedJobIds: string[];
  jobAlerts: JobAlert[];
  reportedJobs: ReportedJob[];
  subscriptions: EmployerSubscription[];
  invoices: BillingInvoice[];
  notifications: AppNotification[];

  // Seeker Actions
  toggleSaveJob: (jobId: string) => Promise<void>;
  submitApplication: (
    jobId: string,
    coverNote: string,
    cvFileName?: string,
    replacementCvFile?: File
  ) => Promise<boolean>;
  updateSeekerProfile: (
    updates: Partial<SeekerProfile>,
    options?: { silentToast?: boolean }
  ) => Promise<boolean>;
  uploadSeekerAvatar: (file: File) => Promise<void>;
  uploadSeekerCv: (file: File) => Promise<void>;
  removeSeekerCv: () => Promise<void>;
  addEducation: (
    item: Omit<EducationItem, 'id' | 'userId'>,
    options?: { silentToast?: boolean }
  ) => Promise<boolean>;
  deleteEducation: (id: string) => Promise<void>;
  addExperience: (
    item: Omit<ExperienceItem, 'id' | 'userId'>,
    options?: { silentToast?: boolean }
  ) => Promise<boolean>;
  deleteExperience: (id: string) => Promise<void>;
  addSkill: (name: string) => Promise<boolean>;
  removeSkill: (name: string) => Promise<void>;
  createJobAlert: (alert: Omit<JobAlert, 'id' | 'seekerId' | 'createdAt'>) => Promise<void>;
  toggleJobAlert: (alertId: string) => Promise<void>;
  deleteJobAlert: (alertId: string) => Promise<void>;
  reportJob: (jobId: string, reason: string, details: string) => Promise<boolean>;

  // Employer Actions
  saveCompanyProfile: (
    companyId: string | null,
    payload: {
      name: string;
      industry: string;
      location: string;
      size: string;
      foundedYear: number;
      website: string;
      email: string;
      phone: string;
      ursbNumber: string;
      summary: string;
      mission: string;
    }
  ) => Promise<void>;
  uploadCompanyLogo: (companyId: string, file: File) => Promise<void>;
  submitCompanyForVerification: (companyId: string, ursbNumber: string) => Promise<void>;
  postJob: (payload: {
    title: string;
    category: string;
    location: string;
    employmentType: EmploymentType;
    salaryMinUgx: number;
    salaryMaxUgx: number;
    experienceLevel: string;
    deadline: string;
    summary: string;
    responsibilities: string[];
    requirements: string[];
    benefits: string[];
  }) => Promise<JobListing | null>;
  updateJobStatus: (jobId: string, status: JobApprovalStatus) => Promise<void>;
  updateApplicationStatus: (applicationId: string, status: ApplicationStatus) => Promise<void>;
  downloadApplicantCv: (app: JobApplication) => Promise<void>;

  // Admin Actions
  verifyEmployer: (companyId: string, status: VerificationStatus) => Promise<void>;
  approveJob: (jobId: string, status: JobApprovalStatus) => Promise<void>;
  updateUserStatus: (userId: string, status: AccountStatus) => Promise<void>;
  resolveReport: (reportId: string, action: 'dismiss' | 'remove_job') => Promise<void>;
  updateSubscriptionPlan: (subscriptionId: string, plan: SubscriptionPlanTier) => Promise<void>;
  markInvoicePaid: (invoiceId: string) => Promise<void>;

  // Notifications & Toasts
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (
    title: string,
    description?: string,
    tone?: ToastTone,
    options?: ToastOptions
  ) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const PROTECTED_PREFIXES = [
  '/dashboard/',
  '/wishlist',
  '/profile',
  '/applications',
  '/post-job',
  '/manage-jobs',
  '/applicants',
  '/company-profile',
];

function isProtectedPath(path: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [searchIntent, setSearchIntent] = useState<SearchQueryParams>({});
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState<boolean>(false);
  const [adminVerified, setAdminVerified] = useState<boolean>(false);
  const [intendedAuthRole, setIntendedAuthRole] = useState<'job_seeker' | 'employer' | null>(null);

  const [profileRow, setProfileRow] = useState<SupabaseProfileRow | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [experience, setExperience] = useState<ExperienceItem[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [jobAlerts, setJobAlerts] = useState<JobAlert[]>([]);
  const [reportedJobs, setReportedJobs] = useState<ReportedJob[]>([]);
  const [subscriptions, setSubscriptions] = useState<EmployerSubscription[]>([]);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [ownedCompany, setOwnedCompany] = useState<Company | null>(null);

  const hadSessionRef = useRef(false);
  const explicitLogoutRef = useRef(false);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const navigate = useCallback((path: string) => {
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (path !== currentFull) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(window.location.pathname || '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearToastTimer = useCallback((id: string) => {
    const existingTimer = toastTimersRef.current.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      toastTimersRef.current.delete(id);
    }
  }, []);

  const dismissToast = useCallback(
    (id: string) => {
      clearToastTimer(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    },
    [clearToastTimer]
  );

  const pushToast = useCallback(
    (
      title: string,
      description?: string,
      tone: ToastTone = 'success',
      options?: ToastOptions
    ) => {
      const cleanTitle = title.trim();
      const cleanDesc = description?.trim() || undefined;
      const persistent = Boolean(options?.persistent);
      const durationMs = options?.durationMs ?? TOAST_DURATIONS_MS[tone];
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = Date.now();

      setToasts((prev) => {
        // Prevent identical duplicate notifications from stacking; move refreshed toast to top
        const filtered = prev.filter((item) => {
          const isDuplicate =
            item.tone === tone &&
            item.title === cleanTitle &&
            (item.description || undefined) === cleanDesc;
          if (isDuplicate) {
            clearToastTimer(item.id);
          }
          return !isDuplicate;
        });

        const nextList: ToastMessage[] = [
          { id, title: cleanTitle, description: cleanDesc, tone, persistent, createdAt: now },
          ...filtered,
        ];

        // Cap visible stack cleanly so mobile and desktop viewports never get flooded
        if (nextList.length > MAX_VISIBLE_TOASTS) {
          const dropped = nextList.slice(MAX_VISIBLE_TOASTS);
          for (const item of dropped) {
            clearToastTimer(item.id);
          }
          return nextList.slice(0, MAX_VISIBLE_TOASTS);
        }

        return nextList;
      });

      if (!persistent) {
        const timerId = window.setTimeout(() => {
          toastTimersRef.current.delete(id);
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, durationMs);
        toastTimersRef.current.set(id, timerId);
      }
    },
    [clearToastTimer]
  );

  useEffect(() => {
    const timersMap = toastTimersRef.current;
    return () => {
      for (const timerId of timersMap.values()) {
        window.clearTimeout(timerId);
      }
      timersMap.clear();
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Dynamically update document title, SEO description, Open Graph, Twitter Card & canonical URL per route
  useEffect(() => {
    const seo = getRouteSeoMeta(currentPath);
    document.title = seo.title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const canonicalUrl = currentOrigin ? `${currentOrigin}${currentPath}` : '';

    setMeta('meta[name="description"]', seo.description);
    setMeta('meta[property="og:title"]', seo.title);
    setMeta('meta[property="og:description"]', seo.description);
    setMeta('meta[name="twitter:title"]', seo.title);
    setMeta('meta[name="twitter:description"]', seo.description);
    if (currentOrigin) {
      setMeta('meta[property="og:url"]', canonicalUrl);
      setMeta('meta[property="og:image"]', `${currentOrigin}${BRAND.ogImagePath}`);
      setMeta('meta[name="twitter:image"]', `${currentOrigin}${BRAND.ogImagePath}`);
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) canonical.setAttribute('href', canonicalUrl);
    }
  }, [currentPath]);

  const clearPrivateWorkspace = useCallback(() => {
    setProfileRow(null);
    setAdminVerified(false);
    setOwnedCompany(null);
    setUsers([]);
    setEducation([]);
    setExperience([]);
    setSkills([]);
    setSavedJobIds([]);
    setApplications([]);
    setJobAlerts([]);
    setReportedJobs([]);
    setSubscriptions([]);
    setInvoices([]);
    setNotifications([]);
  }, []);

  const loadWorkspaceForProfile = useCallback(async (row: SupabaseProfileRow) => {
    try {
      setDataLoading(true);
      setDataError(null);

      const catalog = await supabaseDataService.fetchPublicCatalog();
      setCompanies(catalog.companies);
      setJobs(catalog.jobs);

      if (row.role === 'job_seeker') {
        const seekerData = await supabaseDataService.fetchSeekerWorkspace(row.id);
        setEducation(seekerData.education);
        setExperience(seekerData.experience);
        setSkills(seekerData.skills);
        setSavedJobIds(seekerData.savedJobIds);
        setApplications(seekerData.applications);
        setJobAlerts(seekerData.jobAlerts);
        setNotifications(seekerData.notifications);
      } else if (row.role === 'employer') {
        const empData = await supabaseDataService.fetchEmployerWorkspace(row.id);
        setOwnedCompany(empData.company);
        setApplications(empData.applications);
        setNotifications(empData.notifications);
      } else if (row.role === 'admin') {
        const adminData = await supabaseDataService.fetchAdminWorkspace(row.id);
        setUsers(adminData.users);
        setCompanies(adminData.companies);
        setJobs(adminData.jobs);
        setApplications(adminData.applications);
        setReportedJobs(adminData.reportedJobs);
        setSubscriptions(adminData.subscriptions);
        setInvoices(adminData.invoices);
        setNotifications(adminData.notifications);
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load workspace data.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  const loadPublicOnly = useCallback(async () => {
    try {
      setDataLoading(true);
      setDataError(null);
      const catalog = await supabaseDataService.fetchPublicCatalog();
      setCompanies(catalog.companies);
      setJobs(catalog.jobs);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load job listings.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  const hydrateSessionUser = useCallback(
    async (userId: string | undefined) => {
      if (!userId) {
        clearPrivateWorkspace();
        await loadPublicOnly();
        return;
      }

      const row = await authService.fetchProfileById(userId);
      if (!row || row.status === 'suspended') {
        if (row?.status === 'suspended') {
          await authService.signOut();
          pushToast(
            'Account suspended',
            `Please contact ${BRAND.name} support (${BRAND.supportEmail}).`,
            'error'
          );
        }
        clearPrivateWorkspace();
        await loadPublicOnly();
        return;
      }

      if (row.role === 'admin') {
        const verified = await authService.verifyAdminAccess();
        if (!verified) {
          setAdminVerified(false);
          clearPrivateWorkspace();
          await loadPublicOnly();
          return;
        }
        setAdminVerified(true);
      } else {
        setAdminVerified(false);
      }

      setProfileRow(row);
      await loadWorkspaceForProfile(row);
    },
    [clearPrivateWorkspace, loadPublicOnly, loadWorkspaceForProfile, pushToast]
  );

  // Initialize Supabase Auth session & listen for changes / expired tokens
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (!supabase) {
        if (mounted) {
          setAuthLoading(false);
          setDataLoading(false);
        }
        return;
      }

      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
          await supabase.auth.signOut();
          if (mounted) {
            clearPrivateWorkspace();
            await loadPublicOnly();
          }
        } else if (data.session?.user) {
          hadSessionRef.current = true;
          if (mounted) {
            await hydrateSessionUser(data.session.user.id);
          }
        } else if (mounted) {
          await loadPublicOnly();
        }
      } finally {
        if (mounted) setAuthLoading(false);
      }
    };

    init();

    if (!supabase) return () => {};

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
        navigate('/reset-password');
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (session?.user) {
          hadSessionRef.current = true;
          void hydrateSessionUser(session.user.id);
        }
      }

      if (event === 'SIGNED_OUT') {
        const wasSignedIn = hadSessionRef.current;
        const wasExplicit = explicitLogoutRef.current;
        hadSessionRef.current = false;
        explicitLogoutRef.current = false;
        clearPrivateWorkspace();
        void loadPublicOnly();

        if (wasSignedIn && !wasExplicit) {
          pushToast(
            'Session expired',
            'Your session has ended. Please sign in again to continue.',
            'info'
          );
          if (isProtectedPath(window.location.pathname)) {
            navigate('/');
          }
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [clearPrivateWorkspace, hydrateSessionUser, loadPublicOnly, navigate, pushToast]);

  const currentUser = useMemo<UserProfile | null>(() => {
    if (!profileRow) return null;
    return mapProfileRowToUser(profileRow);
  }, [profileRow]);

  const seekerProfile = useMemo<SeekerProfile>(() => {
    if (!profileRow || profileRow.role !== 'job_seeker') {
      return EMPTY_SEEKER_PROFILE;
    }
    return mapProfileRowToSeeker(profileRow, skills, education, experience);
  }, [profileRow, skills, education, experience]);

  const activeCompany = useMemo<Company | null>(() => {
    if (!profileRow || profileRow.role !== 'employer') return null;
    if (ownedCompany) return ownedCompany;
    return companies.find((c) => c.ownerUserId === profileRow.id) || null;
  }, [profileRow, ownedCompany, companies]);

  const refreshData = useCallback(async () => {
    if (profileRow) {
      await loadWorkspaceForProfile(profileRow);
    } else {
      await loadPublicOnly();
    }
  }, [loadPublicOnly, loadWorkspaceForProfile, profileRow]);

  // =========================================================================
  // AUTH ACTIONS
  // =========================================================================
  const login = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const res = await authService.signIn(email, password);
      if (res.ok && res.user) {
        if (res.role === 'admin') {
          const verified = await authService.verifyAdminAccess();
          if (!verified) {
            await authService.signOut();
            setAdminVerified(false);
            clearPrivateWorkspace();
            return {
              ok: false,
              error: 'Your account is not authorized for administrative access.',
            };
          }
          setAdminVerified(true);
        } else {
          setAdminVerified(false);
        }

        hadSessionRef.current = true;
        const row = await authService.fetchProfileById(res.user.id);
        if (row) {
          setProfileRow(row);
          await loadWorkspaceForProfile(row);
        }
        pushToast(
          `Welcome back, ${res.user.fullName}!`,
          `Good to see you on ${BRAND.name}.`,
          'welcome'
        );
      }
      return res;
    },
    [clearPrivateWorkspace, loadWorkspaceForProfile, pushToast]
  );

  const registerSeeker = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      location: string;
      preferredCategory: string;
      password: string;
    }): Promise<AuthActionResult> => {
      const res = await authService.signUpSeeker(payload);
      if (res.ok && !res.requiresEmailConfirmation && res.user) {
        hadSessionRef.current = true;
        const row = await authService.fetchProfileById(res.user.id);
        if (row) {
          setProfileRow(row);
          await loadWorkspaceForProfile(row);
        }
        pushToast('Account created', 'Complete your profile and upload your CV to apply.');
        navigate('/dashboard/seeker');
      } else if (res.ok && res.requiresEmailConfirmation) {
        pushToast(
          'Verify your email',
          'We sent a confirmation link to your inbox. Verify your email before signing in.',
          'info'
        );
      }
      return res;
    },
    [loadWorkspaceForProfile, navigate, pushToast]
  );

  const registerEmployer = useCallback(
    async (payload: {
      companyName: string;
      ursbNumber: string;
      industry: string;
      contactName: string;
      email: string;
      phone: string;
      location: string;
      password: string;
    }): Promise<AuthActionResult> => {
      const res = await authService.signUpEmployer(payload);
      if (res.ok && !res.requiresEmailConfirmation && res.user) {
        hadSessionRef.current = true;
        const row = await authService.fetchProfileById(res.user.id);
        if (row) {
          setProfileRow(row);
          await loadWorkspaceForProfile(row);
        }
        pushToast(
          'Employer account created',
          'Your company is queued for URSB verification while you set up vacancies.'
        );
        navigate('/dashboard/employer');
      } else if (res.ok && res.requiresEmailConfirmation) {
        pushToast(
          'Verify your work email',
          'Check your inbox to confirm your email address, then sign in.',
          'info'
        );
      }
      return res;
    },
    [loadWorkspaceForProfile, navigate, pushToast]
  );

  const resendVerification = useCallback(
    async (email: string) => {
      const res = await authService.resendVerificationEmail(email);
      if (res.ok) {
        pushToast('Verification email sent', `Check ${email} for a fresh confirmation link.`);
      } else {
        pushToast('Unable to resend', res.error || 'Try again later.', 'error');
      }
      return res;
    },
    [pushToast]
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    return authService.requestPasswordReset(email);
  }, []);

  const completePasswordReset = useCallback(
    async (newPassword: string) => {
      const res = await authService.updatePassword(newPassword);
      if (res.ok) {
        setPasswordRecoveryMode(false);
        pushToast('Password updated', 'Your new password has been saved.');
      }
      return res;
    },
    [pushToast]
  );

  const logout = useCallback(async () => {
    explicitLogoutRef.current = true;
    await authService.signOut();
    setIntendedAuthRole(null);
    clearPrivateWorkspace();
    await loadPublicOnly();
    pushToast('Signed out', `You have been securely signed out of ${BRAND.name}.`, 'info');
    navigate('/');
  }, [clearPrivateWorkspace, loadPublicOnly, navigate, pushToast]);

  // =========================================================================
  // SEEKER ACTIONS
  // =========================================================================
  const toggleSaveJob = useCallback(
    async (jobId: string) => {
      if (!profileRow) {
        setIntendedAuthRole('job_seeker');
        pushToast('Sign in required', 'Sign in with a Job Seeker account to save vacancies.', 'info');
        navigate('/login?role=job_seeker');
        return;
      }
      const alreadySaved = savedJobIds.includes(jobId);
      try {
        await supabaseDataService.toggleSaveJob(profileRow.id, jobId, alreadySaved);
        setSavedJobIds((prev) =>
          alreadySaved ? prev.filter((id) => id !== jobId) : [jobId, ...prev]
        );
        pushToast(
          alreadySaved ? 'Removed from saved jobs' : 'Job saved',
          alreadySaved
            ? 'Removed from your wishlist.'
            : 'Saved to your Job Seeker dashboard.',
          'info'
        );
      } catch (err) {
        pushToast('Action failed', err instanceof Error ? err.message : 'Unable to save job.', 'error');
      }
    },
    [navigate, profileRow, pushToast, savedJobIds]
  );

  const submitApplication = useCallback(
    async (
      jobId: string,
      coverNote: string,
      cvFileName?: string,
      replacementCvFile?: File
    ): Promise<boolean> => {
      if (!profileRow) {
        setIntendedAuthRole('job_seeker');
        pushToast('Sign in required', 'Sign in as a Job Seeker to apply for vacancies.', 'info');
        navigate('/login?role=job_seeker');
        return false;
      }
      if (profileRow.role !== 'job_seeker') {
        pushToast('Job Seeker account required', 'Switch to a Job Seeker account to apply.', 'error');
        return false;
      }

      try {
        let finalCvName = cvFileName || profileRow.cv_file_name || '';
        let finalCvPath = profileRow.cv_storage_path || undefined;

        if (replacementCvFile) {
          const uploaded = await supabaseDataService.uploadCvDocument(profileRow.id, replacementCvFile);
          finalCvName = uploaded.cvFileName;
          finalCvPath = uploaded.cvStoragePath;
          setProfileRow((prev) =>
            prev
              ? {
                  ...prev,
                  cv_file_name: uploaded.cvFileName,
                  cv_file_size: uploaded.cvFileSize,
                  cv_storage_path: uploaded.cvStoragePath,
                  cv_updated_at: uploaded.cvUpdatedAt,
                }
              : prev
          );
        }

        if (!finalCvName) {
          pushToast('CV required', 'Please upload a PDF or DOCX CV before submitting.', 'error');
          return false;
        }

        const created = await supabaseDataService.submitApplication({
          jobId,
          seekerId: profileRow.id,
          seekerName: profileRow.full_name,
          seekerEmail: profileRow.email,
          seekerPhone: profileRow.phone,
          seekerHeadline: profileRow.headline,
          seekerLocation: profileRow.location,
          seekerSkills: skills,
          cvFileName: finalCvName,
          cvStoragePath: finalCvPath,
          coverNote,
        });

        setApplications((prev) => [created, ...prev]);
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, applicantsCount: j.applicantsCount + 1 } : j))
        );
        pushToast('Application submitted', 'Track status updates inside My Applications.');
        return true;
      } catch (err) {
        pushToast(
          'Application failed',
          err instanceof Error ? err.message : 'Unable to submit application.',
          'error'
        );
        return false;
      }
    },
    [navigate, profileRow, pushToast, skills]
  );

  const updateSeekerProfile = useCallback(
    async (
      updates: Partial<SeekerProfile>,
      options?: { silentToast?: boolean }
    ): Promise<boolean> => {
      if (!profileRow) return false;
      try {
        await supabaseDataService.updateProfileRow(profileRow.id, {
          fullName: updates.fullName,
          phone: updates.phone,
          location: updates.location,
          headline: updates.headline,
          bio: updates.bio,
          preferredCategory: updates.preferredCategory,
          yearsExperience: updates.yearsExperience,
          openToRecruiters: updates.openToRecruiters,
          emailAlertsEnabled: updates.emailAlertsEnabled,
          weeklyDigestEnabled: updates.weeklyDigestEnabled,
        });

        setProfileRow((prev) =>
          prev
            ? {
                ...prev,
                ...(updates.fullName !== undefined ? { full_name: updates.fullName } : {}),
                ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
                ...(updates.location !== undefined ? { location: updates.location } : {}),
                ...(updates.headline !== undefined ? { headline: updates.headline } : {}),
                ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
                ...(updates.preferredCategory !== undefined
                  ? { preferred_category: updates.preferredCategory }
                  : {}),
                ...(updates.yearsExperience !== undefined
                  ? { years_experience: updates.yearsExperience }
                  : {}),
                ...(updates.openToRecruiters !== undefined
                  ? { open_to_recruiters: updates.openToRecruiters }
                  : {}),
                ...(updates.emailAlertsEnabled !== undefined
                  ? { email_alerts_enabled: updates.emailAlertsEnabled }
                  : {}),
                ...(updates.weeklyDigestEnabled !== undefined
                  ? { weekly_digest_enabled: updates.weeklyDigestEnabled }
                  : {}),
              }
            : prev
        );
        if (!options?.silentToast) {
          pushToast('Profile updated', 'Your candidate profile has been saved.');
        }
        return true;
      } catch (err) {
        pushToast(
          'Update failed',
          err instanceof Error ? err.message : 'Unable to update profile.',
          'error'
        );
        return false;
      }
    },
    [profileRow, pushToast]
  );

  const uploadSeekerAvatar = useCallback(
    async (file: File) => {
      if (!profileRow) return;
      try {
        const res = await supabaseDataService.uploadProfileImage(profileRow.id, file);
        setProfileRow((prev) =>
          prev
            ? { ...prev, avatar_url: res.avatarUrl, avatar_storage_path: res.avatarStoragePath }
            : prev
        );
        pushToast('Profile photo updated', 'Your new photo is saved.');
      } catch (err) {
        pushToast(
          'Upload failed',
          err instanceof Error ? err.message : 'Unable to upload profile picture.',
          'error'
        );
      }
    },
    [profileRow, pushToast]
  );

  const uploadSeekerCv = useCallback(
    async (file: File) => {
      if (!profileRow) return;
      try {
        const res = await supabaseDataService.uploadCvDocument(profileRow.id, file);
        setProfileRow((prev) =>
          prev
            ? {
                ...prev,
                cv_file_name: res.cvFileName,
                cv_file_size: res.cvFileSize,
                cv_storage_path: res.cvStoragePath,
                cv_updated_at: res.cvUpdatedAt,
              }
            : prev
        );
        pushToast('CV uploaded', `${res.cvFileName} stored securely in your private CV vault.`);
      } catch (err) {
        pushToast(
          'CV upload failed',
          err instanceof Error ? err.message : 'Unable to upload CV.',
          'error'
        );
      }
    },
    [profileRow, pushToast]
  );

  const removeSeekerCv = useCallback(async () => {
    if (!profileRow) return;
    try {
      await supabaseDataService.removeCvDocument(
        profileRow.id,
        profileRow.cv_storage_path ?? undefined
      );
      setProfileRow((prev) =>
        prev
          ? {
              ...prev,
              cv_file_name: null,
              cv_file_size: null,
              cv_storage_path: null,
              cv_updated_at: null,
            }
          : prev
      );
      pushToast('CV removed', undefined, 'info');
    } catch (err) {
      pushToast('Remove failed', err instanceof Error ? err.message : 'Unable to remove CV.', 'error');
    }
  }, [profileRow, pushToast]);

  const addEducation = useCallback(
    async (
      item: Omit<EducationItem, 'id' | 'userId'>,
      options?: { silentToast?: boolean }
    ): Promise<boolean> => {
      if (!profileRow) return false;
      try {
        const created = await supabaseDataService.addEducation(profileRow.id, item);
        setEducation((prev) =>
          prev.some((e) => e.id === created.id) ? prev : [created, ...prev]
        );
        if (!options?.silentToast) {
          pushToast('Education saved', 'Saved to your candidate profile.');
        }
        return true;
      } catch (err) {
        pushToast('Save failed', err instanceof Error ? err.message : 'Unable to add education.', 'error');
        return false;
      }
    },
    [profileRow, pushToast]
  );

  const deleteEducation = useCallback(
    async (id: string) => {
      if (!profileRow) return;
      try {
        await supabaseDataService.deleteEducation(profileRow.id, id);
        setEducation((prev) => prev.filter((e) => e.id !== id));
        pushToast('Education removed', undefined, 'info');
      } catch (err) {
        pushToast('Delete failed', err instanceof Error ? err.message : 'Unable to delete.', 'error');
      }
    },
    [profileRow, pushToast]
  );

  const addExperience = useCallback(
    async (
      item: Omit<ExperienceItem, 'id' | 'userId'>,
      options?: { silentToast?: boolean }
    ): Promise<boolean> => {
      if (!profileRow) return false;
      try {
        const created = await supabaseDataService.addExperience(profileRow.id, item);
        setExperience((prev) =>
          prev.some((e) => e.id === created.id) ? prev : [created, ...prev]
        );
        if (!options?.silentToast) {
          pushToast('Experience saved', 'Saved to your candidate profile.');
        }
        return true;
      } catch (err) {
        pushToast('Save failed', err instanceof Error ? err.message : 'Unable to add experience.', 'error');
        return false;
      }
    },
    [profileRow, pushToast]
  );

  const deleteExperience = useCallback(
    async (id: string) => {
      if (!profileRow) return;
      try {
        await supabaseDataService.deleteExperience(profileRow.id, id);
        setExperience((prev) => prev.filter((e) => e.id !== id));
        pushToast('Experience removed', undefined, 'info');
      } catch (err) {
        pushToast('Delete failed', err instanceof Error ? err.message : 'Unable to delete.', 'error');
      }
    },
    [profileRow, pushToast]
  );

  const addSkill = useCallback(
    async (name: string): Promise<boolean> => {
      if (!profileRow) return false;
      const clean = name.trim();
      if (!clean) return false;
      if (skills.some((s) => s.trim().toLowerCase() === clean.toLowerCase())) {
        return false;
      }
      try {
        await supabaseDataService.addSkill(profileRow.id, clean);
        setSkills((prev) =>
          prev.some((s) => s.trim().toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]
        );
        return true;
      } catch (err) {
        pushToast('Save failed', err instanceof Error ? err.message : 'Unable to add skill.', 'error');
        return false;
      }
    },
    [profileRow, pushToast, skills]
  );

  const removeSkill = useCallback(
    async (name: string) => {
      if (!profileRow) return;
      try {
        await supabaseDataService.removeSkill(profileRow.id, name);
        setSkills((prev) => prev.filter((s) => s !== name));
      } catch (err) {
        pushToast('Delete failed', err instanceof Error ? err.message : 'Unable to remove skill.', 'error');
      }
    },
    [profileRow, pushToast]
  );

  const createJobAlert = useCallback(
    async (alert: Omit<JobAlert, 'id' | 'seekerId' | 'createdAt'>) => {
      if (!profileRow) return;
      try {
        const created = await supabaseDataService.createJobAlert(profileRow.id, alert);
        setJobAlerts((prev) => [created, ...prev]);
        pushToast('Job alert created', `You will receive ${alert.frequency.toLowerCase()} matches.`);
      } catch (err) {
        pushToast('Save failed', err instanceof Error ? err.message : 'Unable to create alert.', 'error');
      }
    },
    [profileRow, pushToast]
  );

  const toggleJobAlert = useCallback(
    async (alertId: string) => {
      if (!profileRow) return;
      const target = jobAlerts.find((a) => a.id === alertId);
      if (!target) return;
      try {
        await supabaseDataService.toggleJobAlert(profileRow.id, alertId, !target.active);
        setJobAlerts((prev) =>
          prev.map((a) => (a.id === alertId ? { ...a, active: !a.active } : a))
        );
      } catch (err) {
        pushToast('Update failed', err instanceof Error ? err.message : 'Unable to update alert.', 'error');
      }
    },
    [jobAlerts, profileRow, pushToast]
  );

  const deleteJobAlert = useCallback(
    async (alertId: string) => {
      if (!profileRow) return;
      try {
        await supabaseDataService.deleteJobAlert(profileRow.id, alertId);
        setJobAlerts((prev) => prev.filter((a) => a.id !== alertId));
        pushToast('Job alert removed', undefined, 'info');
      } catch (err) {
        pushToast('Delete failed', err instanceof Error ? err.message : 'Unable to delete alert.', 'error');
      }
    },
    [profileRow, pushToast]
  );

  const reportJob = useCallback(
    async (jobId: string, reason: string, details: string): Promise<boolean> => {
      if (!profileRow) {
        setIntendedAuthRole('job_seeker');
        pushToast('Sign in required', 'Sign in to report a suspicious listing.', 'info');
        navigate('/login?role=job_seeker');
        return false;
      }
      const job = jobs.find((j) => j.id === jobId);
      const company = companies.find((c) => c.id === job?.companyId);
      if (!job) return false;
      try {
        await supabaseDataService.reportJob({
          jobId,
          jobTitle: job.title,
          companyName: company?.name || 'Employer',
          reportedByUserId: profileRow.id,
          reportedByEmail: profileRow.email,
          reason,
          details,
        });
        pushToast('Report submitted', 'Our trust & safety team will review this vacancy.');
        return true;
      } catch (err) {
        pushToast('Report failed', err instanceof Error ? err.message : 'Unable to submit report.', 'error');
        return false;
      }
    },
    [companies, jobs, navigate, profileRow, pushToast]
  );

  // =========================================================================
  // EMPLOYER ACTIONS
  // =========================================================================
  const saveCompanyProfile = useCallback(
    async (
      companyId: string | null,
      payload: {
        name: string;
        industry: string;
        location: string;
        size: string;
        foundedYear: number;
        website: string;
        email: string;
        phone: string;
        ursbNumber: string;
        summary: string;
        mission: string;
      }
    ) => {
      if (!profileRow) return;
      try {
        const saved = await supabaseDataService.createOrUpdateCompany(
          profileRow.id,
          companyId,
          payload
        );
        setOwnedCompany(saved);
        setCompanies((prev) => {
          const exists = prev.some((c) => c.id === saved.id);
          return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
        });
        pushToast('Company profile saved', 'Your organization profile is updated.');
      } catch (err) {
        pushToast(
          'Save failed',
          err instanceof Error ? err.message : 'Unable to save company profile.',
          'error'
        );
      }
    },
    [profileRow, pushToast]
  );

  const uploadCompanyLogo = useCallback(
    async (companyId: string, file: File) => {
      try {
        const res = await supabaseDataService.uploadCompanyLogo(companyId, file);
        setOwnedCompany((prev) =>
          prev && prev.id === companyId
            ? { ...prev, logoUrl: res.logoUrl, logoStoragePath: res.logoStoragePath }
            : prev
        );
        setCompanies((prev) =>
          prev.map((c) =>
            c.id === companyId
              ? { ...c, logoUrl: res.logoUrl, logoStoragePath: res.logoStoragePath }
              : c
          )
        );
        pushToast('Company logo updated', 'Your organization emblem has been uploaded.');
      } catch (err) {
        pushToast(
          'Logo upload failed',
          err instanceof Error ? err.message : 'Unable to upload company logo.',
          'error'
        );
      }
    },
    [pushToast]
  );

  const submitCompanyForVerification = useCallback(
    async (companyId: string, ursbNumber: string) => {
      try {
        const updated = await supabaseDataService.submitCompanyForVerification(
          companyId,
          ursbNumber
        );
        setOwnedCompany(updated);
        setCompanies((prev) => prev.map((c) => (c.id === companyId ? updated : c)));
        pushToast(
          'Submitted for verification',
          'Our verification team will review your URSB registration shortly.'
        );
      } catch (err) {
        pushToast(
          'Submission failed',
          err instanceof Error ? err.message : 'Unable to submit for verification.',
          'error'
        );
      }
    },
    [pushToast]
  );

  const postJob = useCallback(
    async (payload: {
      title: string;
      category: string;
      location: string;
      employmentType: EmploymentType;
      salaryMinUgx: number;
      salaryMaxUgx: number;
      experienceLevel: string;
      deadline: string;
      summary: string;
      responsibilities: string[];
      requirements: string[];
      benefits: string[];
    }): Promise<JobListing | null> => {
      if (!activeCompany) {
        pushToast('Company profile required', 'Create your company profile first.', 'error');
        return null;
      }
      try {
        const created = await supabaseDataService.postJob(activeCompany.id, payload);
        setJobs((prev) => [created, ...prev]);
        pushToast(
          created.approvalStatus === 'approved'
            ? 'Vacancy published'
            : 'Vacancy submitted for approval',
          created.approvalStatus === 'approved'
            ? 'Candidates across Uganda can now view and apply.'
            : 'Your listing will be published once your company URSB verification is approved.'
        );
        return created;
      } catch (err) {
        pushToast('Publish failed', err instanceof Error ? err.message : 'Unable to post job.', 'error');
        return null;
      }
    },
    [activeCompany, pushToast]
  );

  const updateJobStatus = useCallback(
    async (jobId: string, status: JobApprovalStatus) => {
      try {
        await supabaseDataService.updateJobStatus(jobId, status);
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, approvalStatus: status } : j))
        );
        pushToast('Vacancy status updated', `Listing marked as ${status}.`, 'info');
      } catch (err) {
        pushToast('Update failed', err instanceof Error ? err.message : 'Unable to update vacancy.', 'error');
      }
    },
    [pushToast]
  );

  const updateApplicationStatus = useCallback(
    async (applicationId: string, status: ApplicationStatus) => {
      try {
        await supabaseDataService.updateApplicationStatus(applicationId, status);
        setApplications((prev) =>
          prev.map((a) =>
            a.id === applicationId
              ? { ...a, status, updatedAt: new Date().toISOString().slice(0, 10) }
              : a
          )
        );
        const labels: Record<ApplicationStatus, string> = {
          submitted: 'Submitted',
          under_review: 'Under Review',
          shortlisted: 'Shortlisted',
          interview: 'Interview Scheduled',
          rejected: 'Declined',
        };
        pushToast('Candidate updated', `Application moved to ${labels[status]}.`);
      } catch (err) {
        pushToast(
          'Update failed',
          err instanceof Error ? err.message : 'Unable to update application.',
          'error'
        );
      }
    },
    [pushToast]
  );

  const downloadApplicantCv = useCallback(
    async (app: JobApplication) => {
      try {
        if (!app.cvStoragePath) {
          pushToast(
            'CV file unavailable',
            'This application does not have an attached storage document.',
            'info'
          );
          return;
        }
        const signedUrl = await supabaseDataService.createCvSignedUrl(app.cvStoragePath);
        const link = document.createElement('a');
        link.href = signedUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.download = app.cvFileName || 'candidate_cv.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        pushToast('CV ready', `Generated secure access link for ${app.cvFileName}.`);
      } catch (err) {
        pushToast(
          'Access denied',
          err instanceof Error ? err.message : 'Unable to download candidate CV.',
          'error'
        );
      }
    },
    [pushToast]
  );

  // =========================================================================
  // ADMIN ACTIONS
  // =========================================================================
  const verifyEmployer = useCallback(
    async (companyId: string, status: VerificationStatus) => {
      try {
        await supabaseDataService.verifyEmployer(companyId, status);
        setCompanies((prev) =>
          prev.map((c) => (c.id === companyId ? { ...c, verificationStatus: status } : c))
        );
        pushToast('Employer verification updated', `Company status set to ${status}.`);
      } catch (err) {
        pushToast('Action failed', err instanceof Error ? err.message : 'Unable to verify employer.', 'error');
      }
    },
    [pushToast]
  );

  const approveJob = useCallback(
    async (jobId: string, status: JobApprovalStatus) => {
      try {
        await supabaseDataService.approveJob(jobId, status);
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, approvalStatus: status } : j))
        );
        pushToast('Job moderation updated', `Listing is now ${status}.`);
      } catch (err) {
        pushToast('Action failed', err instanceof Error ? err.message : 'Unable to moderate job.', 'error');
      }
    },
    [pushToast]
  );

  const updateUserStatus = useCallback(
    async (userId: string, status: AccountStatus) => {
      try {
        await supabaseDataService.updateUserStatus(userId, status);
        setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status } : u)));
        pushToast('User account updated', `Account status set to ${status}.`, 'info');
      } catch (err) {
        pushToast('Action failed', err instanceof Error ? err.message : 'Unable to update user.', 'error');
      }
    },
    [pushToast]
  );

  const resolveReport = useCallback(
    async (reportId: string, action: 'dismiss' | 'remove_job') => {
      const target = reportedJobs.find((r) => r.id === reportId);
      try {
        await supabaseDataService.resolveReport(reportId, action, target?.jobId);
        setReportedJobs((prev) =>
          prev.map((r) =>
            r.id === reportId
              ? { ...r, status: action === 'dismiss' ? 'dismissed' : 'resolved' }
              : r
          )
        );
        if (action === 'remove_job' && target) {
          setJobs((prev) =>
            prev.map((j) =>
              j.id === target.jobId ? { ...j, approvalStatus: 'rejected' } : j
            )
          );
        }
        pushToast(
          action === 'remove_job' ? 'Vacancy removed' : 'Report dismissed',
          action === 'remove_job'
            ? 'The flagged vacancy has been unpublished.'
            : 'The report has been closed without action.',
          'info'
        );
      } catch (err) {
        pushToast('Action failed', err instanceof Error ? err.message : 'Unable to resolve report.', 'error');
      }
    },
    [pushToast, reportedJobs]
  );

  const updateSubscriptionPlan = useCallback(
    async (subscriptionId: string, plan: SubscriptionPlanTier) => {
      const planMeta: Record<SubscriptionPlanTier, { fee: number; slots: number }> = {
        Starter: { fee: 0, slots: 2 },
        Growth: { fee: 350000, slots: 10 },
        Enterprise: { fee: 1200000, slots: 30 },
      };
      try {
        await supabaseDataService.updateSubscriptionPlan(subscriptionId, plan);
        setSubscriptions((prev) =>
          prev.map((s) =>
            s.id === subscriptionId
              ? {
                  ...s,
                  plan,
                  monthlyFeeUgx: planMeta[plan].fee,
                  jobSlotsLimit: planMeta[plan].slots,
                  status: 'active',
                }
              : s
          )
        );
        pushToast('Subscription updated', `Employer plan switched to ${plan}.`);
      } catch (err) {
        pushToast('Update failed', err instanceof Error ? err.message : 'Unable to update plan.', 'error');
      }
    },
    [pushToast]
  );

  const markInvoicePaid = useCallback(
    async (invoiceId: string) => {
      try {
        await supabaseDataService.markInvoicePaid(invoiceId);
        setInvoices((prev) =>
          prev.map((inv) => (inv.id === invoiceId ? { ...inv, status: 'paid' } : inv))
        );
        pushToast('Receipt confirmed', 'Invoice ledger entry marked as paid.');
      } catch (err) {
        pushToast('Action failed', err instanceof Error ? err.message : 'Unable to confirm receipt.', 'error');
      }
    },
    [pushToast]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await supabaseDataService.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      // Ignore transient error
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    if (!profileRow) return;
    try {
      await supabaseDataService.markAllNotificationsRead(profileRow.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // Ignore transient error
    }
  }, [profileRow]);

  const value: AppContextValue = {
    currentPath,
    navigate,
    searchIntent,
    setSearchIntent,
    supabaseConfigured: isSupabaseConfigured,
    authLoading,
    dataLoading,
    dataError,
    passwordRecoveryMode,
    currentUser,
    activeCompany,
    adminVerified,
    intendedAuthRole,
    setIntendedAuthRole,
    login,
    registerSeeker,
    registerEmployer,
    resendVerification,
    requestPasswordReset,
    completePasswordReset,
    logout,
    refreshData,
    companies,
    jobs,
    users,
    seekerProfile,
    applications,
    savedJobIds,
    jobAlerts,
    reportedJobs,
    subscriptions,
    invoices,
    notifications,
    toggleSaveJob,
    submitApplication,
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
    createJobAlert,
    toggleJobAlert,
    deleteJobAlert,
    reportJob,
    saveCompanyProfile,
    uploadCompanyLogo,
    submitCompanyForVerification,
    postJob,
    updateJobStatus,
    updateApplicationStatus,
    downloadApplicantCv,
    verifyEmployer,
    approveJob,
    updateUserStatus,
    resolveReport,
    updateSubscriptionPlan,
    markInvoicePaid,
    markNotificationRead,
    markAllNotificationsRead,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
