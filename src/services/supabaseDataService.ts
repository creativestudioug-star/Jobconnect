import {
  STORAGE_BUCKETS,
  SUPABASE_TABLES,
  requireSupabase,
  supabase,
} from '../lib/supabaseClient';
import {
  AccountStatus,
  AppNotification,
  ApplicationDeliveryMode,
  ApplicationEmailLog,
  ApplicationStatus,
  BillingInvoice,
  Company,
  EducationItem,
  EmailDeliveryStatus,
  EmployerSubscription,
  EmploymentType,
  ExperienceItem,
  JobAlert,
  JobApplication,
  JobApprovalStatus,
  JobListing,
  JobTitleOption,
  ReportedJob,
  Sector,
  Subcategory,
  SubscriptionPlanTier,
  UserProfile,
  VerificationStatus,
} from '../types/database';
import { SupabaseProfileRow, mapProfileRowToUser } from './authService';
import {
  sanitizeStorageFileName,
  validateCvFile,
  validateImageUploadFile,
} from './fileValidation';
import { formatSalaryRange } from './repository';

async function getEdgeFunctionAuthHeaders(
  client: ReturnType<typeof requireSupabase>
): Promise<Record<string, string> | null> {
  const { data } = await client.auth.getSession();
  let accessToken = data.session?.access_token;
  if (!accessToken) {
    const { data: refreshed } = await client.auth.refreshSession();
    accessToken = refreshed.session?.access_token;
  }
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : null;
}

async function extractEdgeFunctionError(
  error: unknown,
  functionName: string,
  fallback: string
): Promise<string> {
  const errObj = error as { message?: string; context?: unknown } | null;
  const ctx = errObj?.context;
  if (ctx instanceof Response) {
    try {
      const payload = (await ctx.clone().json()) as { error?: string; message?: string };
      if (payload?.error) return payload.error;
      if (payload?.message) return payload.message;
    } catch {
      // Ignore non-JSON error payloads
    }
  }

  const msg = errObj?.message || '';
  if (/Failed to send a request to the Edge Function|Failed to fetch/i.test(msg)) {
    return `Could not reach the "${functionName}" Edge Function. Deploy supabase/functions/${functionName} to your Supabase project with RESEND_API_KEY configured (see supabase/README.md).`;
  }

  return msg || fallback;
}

interface SectorRow {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface SubcategoryRow {
  id: string;
  sector_id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface JobTitleRow {
  id: string;
  subcategory_id: string;
  title: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface CompanyRow {
  id: string;
  owner_user_id: string | null;
  name: string;
  slug: string;
  industry: string;
  sector_id?: string | null;
  location: string;
  size: string;
  founded_year: number;
  website: string;
  email: string;
  application_email?: string | null;
  application_email_verified?: boolean | null;
  application_email_verified_at?: string | null;
  application_delivery_mode?: ApplicationDeliveryMode | null;
  phone: string;
  ursb_number: string;
  verification_status: VerificationStatus;
  logo_key: string;
  logo_url: string | null;
  logo_storage_path: string | null;
  brand_color: string;
  summary: string;
  mission: string;
  benefits: string[];
  is_sample?: boolean | null;
  created_at: string;
}

interface JobRow {
  id: string;
  company_id: string;
  title: string;
  category: string;
  sector_id?: string | null;
  subcategory_id?: string | null;
  job_title_id?: string | null;
  subcategory_name?: string | null;
  is_custom_title?: boolean | null;
  location: string;
  employment_type: EmploymentType;
  salary_min_ugx: number;
  salary_max_ugx: number;
  salary_display: string;
  experience_level: string;
  deadline: string;
  featured: boolean;
  approval_status: JobApprovalStatus;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  skills?: string[] | null;
  benefits: string[];
  application_method?: string | null;
  applicants_count: number;
  views_count?: number | null;
  is_sample?: boolean | null;
  created_at: string;
}

interface ApplicationRow {
  id: string;
  application_reference?: string | null;
  job_id: string;
  seeker_id: string;
  seeker_name: string;
  seeker_email: string;
  seeker_phone: string;
  seeker_headline: string;
  seeker_location: string;
  seeker_skills: string[];
  cv_file_name: string;
  cv_storage_path: string | null;
  cover_note: string;
  status: ApplicationStatus;
  withdrawn_at?: string | null;
  email_delivery_status?: EmailDeliveryStatus | null;
  email_delivery_attempts?: number | null;
  email_delivery_error?: string | null;
  email_last_attempt_at?: string | null;
  email_sent_at?: string | null;
  applicant_confirmation_sent?: boolean | null;
  created_at: string;
  updated_at: string;
}

interface EducationRow {
  id: string;
  user_id: string;
  degree: string;
  institution: string;
  graduation_year: string;
}

interface ExperienceRow {
  id: string;
  user_id: string;
  title: string;
  company: string;
  period: string;
  summary: string;
}

interface SkillRow {
  id: string;
  user_id: string;
  name: string;
}

interface JobAlertRow {
  id: string;
  seeker_id: string;
  title: string;
  keyword: string;
  location: string;
  category: string;
  sector_id?: string | null;
  subcategory_id?: string | null;
  frequency: 'Daily' | 'Weekly';
  active: boolean;
  created_at: string;
}

interface ReportedJobRow {
  id: string;
  job_id: string;
  job_title: string;
  company_name: string;
  reported_by_email: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  created_at: string;
}

interface SubscriptionRow {
  id: string;
  company_id: string;
  company_name: string;
  plan: SubscriptionPlanTier;
  monthly_fee_ugx: number;
  job_slots_limit: number;
  job_slots_used: number;
  status: 'active' | 'trial' | 'past_due';
  renewal_date: string;
}

interface InvoiceRow {
  id: string;
  invoice_number: string;
  company_id: string;
  company_name: string;
  plan: SubscriptionPlanTier;
  amount_ugx: number;
  payment_channel: 'MTN MoMo Business' | 'Airtel Money' | 'Bank EFT (Stanbic)';
  status: 'paid' | 'pending_verification' | 'overdue';
  issued_at: string;
  due_date: string;
}

interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'application' | 'verification' | 'job_alert' | 'system';
  read: boolean;
  link_path: string | null;
  created_at: string;
}

function formatPostedRelative(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;
  return iso.slice(0, 10);
}

function toTaxonomySlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function isMissingTaxonomyRelation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = (error.code || '').toUpperCase();
  const msg = (error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

function mapSector(row: SectorRow): Sector {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSubcategory(row: SubcategoryRow): Subcategory {
  return {
    id: row.id,
    sectorId: row.sector_id,
    name: row.name,
    slug: row.slug,
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapJobTitleOption(row: JobTitleRow): JobTitleOption {
  return {
    id: row.id,
    subcategoryId: row.subcategory_id,
    title: row.title,
    slug: row.slug,
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCompany(row: CompanyRow): Company {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id || '',
    name: row.name,
    slug: row.slug,
    industry: row.industry,
    sectorId: row.sector_id ?? undefined,
    location: row.location,
    size: row.size,
    foundedYear: Number(row.founded_year ?? 2022),
    website: row.website || '',
    email: row.email,
    applicationEmail: row.application_email ?? row.email,
    applicationEmailVerified: Boolean(row.application_email_verified),
    applicationEmailVerifiedAt: row.application_email_verified_at ?? undefined,
    applicationDeliveryMode: row.application_delivery_mode ?? 'both',
    phone: row.phone || '',
    ursbNumber: row.ursb_number || 'URSB-PENDING',
    verificationStatus: row.verification_status,
    logoKey: row.logo_key || 'generic',
    logoUrl: row.logo_url ?? undefined,
    logoStoragePath: row.logo_storage_path ?? undefined,
    brandColor: row.brand_color || '#102A43',
    summary: row.summary || '',
    mission: row.mission || '',
    benefits: Array.isArray(row.benefits) ? row.benefits : [],
    isSample: Boolean(row.is_sample),
    createdAt: row.created_at.slice(0, 10),
  };
}

function mapJob(row: JobRow): JobListing {
  return {
    id: row.id,
    companyId: row.company_id,
    title: row.title,
    category: row.category,
    sectorId: row.sector_id ?? undefined,
    subcategoryId: row.subcategory_id ?? undefined,
    jobTitleId: row.job_title_id ?? undefined,
    subcategoryName: row.subcategory_name ?? undefined,
    isCustomTitle: Boolean(row.is_custom_title),
    location: row.location,
    employmentType: row.employment_type,
    salaryMinUgx: Number(row.salary_min_ugx),
    salaryMaxUgx: Number(row.salary_max_ugx),
    salaryDisplay: row.salary_display,
    experienceLevel: row.experience_level,
    deadline: String(row.deadline).slice(0, 10),
    postedAt: formatPostedRelative(row.created_at),
    postedDate: String(row.created_at).slice(0, 10),
    featured: Boolean(row.featured),
    approvalStatus: row.approval_status,
    summary: row.summary,
    responsibilities: Array.isArray(row.responsibilities) ? row.responsibilities : [],
    requirements: Array.isArray(row.requirements) ? row.requirements : [],
    skills: Array.isArray(row.skills) ? row.skills : [],
    benefits: Array.isArray(row.benefits) ? row.benefits : [],
    applicationMethod: row.application_method ?? undefined,
    applicantsCount: Number(row.applicants_count ?? 0),
    viewsCount: Number(row.views_count ?? 0),
    isSample: Boolean(row.is_sample),
  };
}

function mapApplication(row: ApplicationRow): JobApplication {
  return {
    id: row.id,
    applicationReference:
      row.application_reference ??
      `JC256-${row.created_at.slice(0, 10).replace(/-/g, '')}-${row.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`,
    jobId: row.job_id,
    seekerId: row.seeker_id,
    seekerName: row.seeker_name,
    seekerEmail: row.seeker_email,
    seekerPhone: row.seeker_phone || '',
    seekerHeadline: row.seeker_headline || '',
    seekerLocation: row.seeker_location || '',
    seekerSkills: Array.isArray(row.seeker_skills) ? row.seeker_skills : [],
    cvFileName: row.cv_file_name,
    cvStoragePath: row.cv_storage_path ?? undefined,
    coverNote: row.cover_note || '',
    status: row.status,
    withdrawnAt: row.withdrawn_at ? row.withdrawn_at.slice(0, 10) : undefined,
    emailDeliveryStatus: row.email_delivery_status ?? 'pending',
    emailDeliveryAttempts: Number(row.email_delivery_attempts ?? 0),
    emailDeliveryError: row.email_delivery_error ?? undefined,
    emailLastAttemptAt: row.email_last_attempt_at ?? undefined,
    emailSentAt: row.email_sent_at ?? undefined,
    applicantConfirmationSent: Boolean(row.applicant_confirmation_sent),
    appliedAt: row.created_at.slice(0, 10),
    updatedAt: row.updated_at.slice(0, 10),
  };
}

function mapNotification(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    message: row.message,
    type: row.type,
    read: Boolean(row.read),
    linkPath: row.link_path ?? undefined,
    createdAt: row.created_at,
  };
}

export const supabaseDataService = {
  async fetchPublicCatalog(): Promise<{ companies: Company[]; jobs: JobListing[] }> {
    if (!supabase) {
      return { companies: [], jobs: [] };
    }

    const [companiesRes, jobsRes] = await Promise.all([
      supabase.from(SUPABASE_TABLES.companies).select('*').order('created_at', { ascending: false }),
      supabase
        .from(SUPABASE_TABLES.jobs)
        .select('*')
        .order('featured', { ascending: false })
        .order('created_at', { ascending: false }),
    ]);

    if (companiesRes.error) {
      throw new Error(`Failed to load companies: ${companiesRes.error.message}`);
    }
    if (jobsRes.error) {
      throw new Error(`Failed to load vacancies: ${jobsRes.error.message}`);
    }

    return {
      companies: ((companiesRes.data || []) as CompanyRow[]).map(mapCompany),
      jobs: ((jobsRes.data || []) as JobRow[]).map(mapJob),
    };
  },

  async recordJobView(
    jobId: string
  ): Promise<{ viewsCount: number; counted: boolean; reason?: string } | null> {
    if (!supabase || !jobId) return null;

    const VISITOR_STORAGE_KEY = 'jc256_visitor_id';
    const SESSION_VIEWED_PREFIX = 'jc256_viewed_job_';

    let visitorToken = '';
    try {
      const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY) || '';
      if (/^[A-Za-z0-9_-]{16,128}$/.test(existing)) {
        visitorToken = existing;
      } else {
        const raw =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID().replace(/-/g, '')
            : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
        visitorToken = raw.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
        window.localStorage.setItem(VISITOR_STORAGE_KEY, visitorToken);
      }
    } catch {
      visitorToken = `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`.padEnd(20, '0');
    }

    try {
      const alreadyTrackedInSession = window.sessionStorage.getItem(
        `${SESSION_VIEWED_PREFIX}${jobId}`
      );
      if (alreadyTrackedInSession === '1') {
        return null;
      }
    } catch {
      // sessionStorage unavailable; server-side unique window still deduplicates
    }

    const { data, error } = await supabase.rpc('record_job_view', {
      p_job_id: jobId,
      p_visitor_token: visitorToken,
    });

    if (error || !data) {
      return null;
    }

    const payload = data as { views_count?: number; counted?: boolean; reason?: string };

    try {
      if (payload.reason === 'recorded' || payload.reason === 'deduplicated') {
        window.sessionStorage.setItem(`${SESSION_VIEWED_PREFIX}${jobId}`, '1');
      }
    } catch {
      // ignore storage errors
    }

    return {
      viewsCount: Number(payload.views_count ?? 0),
      counted: Boolean(payload.counted),
      reason: payload.reason,
    };
  },

  async fetchTaxonomy(): Promise<{
    sectors: Sector[];
    subcategories: Subcategory[];
    jobTitles: JobTitleOption[];
    migrationPending: boolean;
  }> {
    if (!supabase) {
      return { sectors: [], subcategories: [], jobTitles: [], migrationPending: false };
    }

    const [sectorsRes, subcategoriesRes] = await Promise.all([
      supabase
        .from(SUPABASE_TABLES.sectors)
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true }),
      supabase
        .from(SUPABASE_TABLES.subcategories)
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true }),
    ]);

    if (
      isMissingTaxonomyRelation(sectorsRes.error) ||
      isMissingTaxonomyRelation(subcategoriesRes.error)
    ) {
      return { sectors: [], subcategories: [], jobTitles: [], migrationPending: true };
    }

    if (sectorsRes.error) {
      throw new Error(`Failed to load employment sectors: ${sectorsRes.error.message}`);
    }
    if (subcategoriesRes.error) {
      throw new Error(`Failed to load sector subcategories: ${subcategoriesRes.error.message}`);
    }

    // Fetch all job titles in paginated batches to avoid Supabase's 1000-row default cap
    const allTitleRows: JobTitleRow[] = [];
    const batchSize = 1000;
    let from = 0;

    while (true) {
      const { data: titleBatch, error: titleErr } = await supabase
        .from(SUPABASE_TABLES.jobTitles)
        .select('*')
        .order('sort_order', { ascending: true })
        .order('title', { ascending: true })
        .range(from, from + batchSize - 1);

      if (isMissingTaxonomyRelation(titleErr)) {
        return { sectors: [], subcategories: [], jobTitles: [], migrationPending: true };
      }
      if (titleErr) {
        throw new Error(`Failed to load job titles: ${titleErr.message}`);
      }

      const rows = (titleBatch || []) as JobTitleRow[];
      allTitleRows.push(...rows);
      if (rows.length < batchSize) break;
      from += batchSize;
    }

    return {
      sectors: ((sectorsRes.data || []) as SectorRow[]).map(mapSector),
      subcategories: ((subcategoriesRes.data || []) as SubcategoryRow[]).map(mapSubcategory),
      jobTitles: allTitleRows.map(mapJobTitleOption),
      migrationPending: false,
    };
  },

  async fetchNotifications(userId: string): Promise<AppNotification[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from(SUPABASE_TABLES.notifications)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(25);

    if (error) return [];
    return ((data || []) as NotificationRow[]).map(mapNotification);
  },

  async markNotificationRead(notificationId: string): Promise<void> {
    const client = requireSupabase();
    await client
      .from(SUPABASE_TABLES.notifications)
      .update({ read: true })
      .eq('id', notificationId);
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    const client = requireSupabase();
    await client
      .from(SUPABASE_TABLES.notifications)
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false);
  },

  // =========================================================================
  // JOB SEEKER DATA & STORAGE
  // =========================================================================
  async fetchSeekerWorkspace(userId: string): Promise<{
    education: EducationItem[];
    experience: ExperienceItem[];
    skills: string[];
    savedJobIds: string[];
    applications: JobApplication[];
    jobAlerts: JobAlert[];
    notifications: AppNotification[];
  }> {
    const client = requireSupabase();
    const [eduRes, expRes, skillsRes, savedRes, appsRes, alertsRes, notifRes] = await Promise.all([
      client
        .from(SUPABASE_TABLES.education)
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      client
        .from(SUPABASE_TABLES.experience)
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      client
        .from(SUPABASE_TABLES.skills)
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      client.from(SUPABASE_TABLES.savedJobs).select('job_id').eq('user_id', userId),
      client
        .from(SUPABASE_TABLES.jobApplications)
        .select('*')
        .eq('seeker_id', userId)
        .order('created_at', { ascending: false }),
      client
        .from(SUPABASE_TABLES.jobAlerts)
        .select('*')
        .eq('seeker_id', userId)
        .order('created_at', { ascending: false }),
      this.fetchNotifications(userId),
    ]);

    return {
      education: ((eduRes.data || []) as EducationRow[]).map((r) => ({
        id: r.id,
        userId: r.user_id,
        degree: r.degree,
        institution: r.institution,
        year: r.graduation_year,
      })),
      experience: ((expRes.data || []) as ExperienceRow[]).map((r) => ({
        id: r.id,
        userId: r.user_id,
        title: r.title,
        company: r.company,
        period: r.period,
        summary: r.summary,
      })),
      skills: ((skillsRes.data || []) as SkillRow[]).map((r) => r.name),
      savedJobIds: ((savedRes.data || []) as Array<{ job_id: string }>).map((r) => r.job_id),
      applications: ((appsRes.data || []) as ApplicationRow[]).map(mapApplication),
      jobAlerts: ((alertsRes.data || []) as JobAlertRow[]).map((r) => ({
        id: r.id,
        seekerId: r.seeker_id,
        title: r.title,
        keyword: r.keyword,
        location: r.location,
        category: r.category,
        sectorId: r.sector_id ?? undefined,
        subcategoryId: r.subcategory_id ?? undefined,
        frequency: r.frequency,
        active: r.active,
        createdAt: r.created_at.slice(0, 10),
      })),
      notifications: notifRes,
    };
  },

  async updateProfileRow(
    userId: string,
    updates: {
      fullName?: string;
      phone?: string;
      location?: string;
      headline?: string;
      bio?: string;
      preferredCategory?: string;
      yearsExperience?: number;
      openToRecruiters?: boolean;
      emailAlertsEnabled?: boolean;
      weeklyDigestEnabled?: boolean;
    }
  ): Promise<void> {
    const client = requireSupabase();
    const payload: Record<string, unknown> = {};
    if (updates.fullName !== undefined) payload.full_name = updates.fullName;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.location !== undefined) payload.location = updates.location;
    if (updates.headline !== undefined) payload.headline = updates.headline;
    if (updates.bio !== undefined) payload.bio = updates.bio;
    if (updates.preferredCategory !== undefined)
      payload.preferred_category = updates.preferredCategory;
    if (updates.yearsExperience !== undefined) payload.years_experience = updates.yearsExperience;
    if (updates.openToRecruiters !== undefined)
      payload.open_to_recruiters = updates.openToRecruiters;
    if (updates.emailAlertsEnabled !== undefined)
      payload.email_alerts_enabled = updates.emailAlertsEnabled;
    if (updates.weeklyDigestEnabled !== undefined)
      payload.weekly_digest_enabled = updates.weeklyDigestEnabled;

    const { error } = await client
      .from(SUPABASE_TABLES.profiles)
      .update(payload)
      .eq('id', userId);
    if (error) throw new Error(error.message);
  },

  async uploadProfileImage(
    userId: string,
    file: File
  ): Promise<{ avatarUrl: string; avatarStoragePath: string }> {
    const check = validateImageUploadFile(file);
    if (!check.valid) throw new Error(check.error || 'Invalid profile image.');

    const client = requireSupabase();
    const storagePath = `${userId}/${sanitizeStorageFileName(file.name, 'avatar.png')}`;

    const { error: uploadErr } = await client.storage
      .from(STORAGE_BUCKETS.profileImages)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: true,
      });

    if (uploadErr) throw new Error(`Profile picture upload failed: ${uploadErr.message}`);

    const { data: urlData } = client.storage
      .from(STORAGE_BUCKETS.profileImages)
      .getPublicUrl(storagePath);

    const { error: updateErr } = await client
      .from(SUPABASE_TABLES.profiles)
      .update({
        avatar_url: urlData.publicUrl,
        avatar_storage_path: storagePath,
      })
      .eq('id', userId);

    if (updateErr) throw new Error(updateErr.message);

    return {
      avatarUrl: urlData.publicUrl,
      avatarStoragePath: storagePath,
    };
  },

  async uploadCvDocument(
    userId: string,
    file: File
  ): Promise<{
    cvFileName: string;
    cvFileSize: string;
    cvStoragePath: string;
    cvUpdatedAt: string;
  }> {
    const check = validateCvFile(file);
    if (!check.valid) throw new Error(check.error || 'Invalid CV file.');

    const client = requireSupabase();
    const storagePath = `${userId}/${sanitizeStorageFileName(file.name, 'cv.pdf')}`;
    const sizeLabel = `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const nowIso = new Date().toISOString();

    const { error: uploadErr } = await client.storage
      .from(STORAGE_BUCKETS.cvDocuments)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type || 'application/pdf',
        upsert: false,
      });

    if (uploadErr) throw new Error(`CV upload failed: ${uploadErr.message}`);

    const { error: updateErr } = await client
      .from(SUPABASE_TABLES.profiles)
      .update({
        cv_file_name: file.name,
        cv_file_size: sizeLabel,
        cv_storage_path: storagePath,
        cv_updated_at: nowIso,
      })
      .eq('id', userId);

    if (updateErr) throw new Error(updateErr.message);

    return {
      cvFileName: file.name,
      cvFileSize: sizeLabel,
      cvStoragePath: storagePath,
      cvUpdatedAt: nowIso.slice(0, 10),
    };
  },

  async removeCvDocument(userId: string, storagePath?: string): Promise<void> {
    const client = requireSupabase();
    if (storagePath) {
      await client.storage.from(STORAGE_BUCKETS.cvDocuments).remove([storagePath]);
    }
    const { error } = await client
      .from(SUPABASE_TABLES.profiles)
      .update({
        cv_file_name: null,
        cv_file_size: null,
        cv_storage_path: null,
        cv_updated_at: null,
      })
      .eq('id', userId);
    if (error) throw new Error(error.message);
  },

  async createCvSignedUrl(storagePath: string): Promise<string> {
    const client = requireSupabase();
    const { data, error } = await client.storage
      .from(STORAGE_BUCKETS.cvDocuments)
      .createSignedUrl(storagePath, 120);

    if (error || !data?.signedUrl) {
      throw new Error(error?.message || 'Unable to generate secure download link for CV.');
    }
    return data.signedUrl;
  },

  async addEducation(
    userId: string,
    payload: { degree: string; institution: string; year: string }
  ): Promise<EducationItem> {
    const client = requireSupabase();
    const degree = payload.degree.trim();
    const institution = payload.institution.trim();
    const year = payload.year.trim();

    const { data: existingRows } = await client
      .from(SUPABASE_TABLES.education)
      .select('*')
      .eq('user_id', userId);

    const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, ' ');
    const match = ((existingRows || []) as EducationRow[]).find(
      (r) =>
        norm(r.degree) === norm(degree) &&
        norm(r.institution) === norm(institution) &&
        norm(r.graduation_year) === norm(year)
    );

    if (match) {
      return {
        id: match.id,
        userId: match.user_id,
        degree: match.degree,
        institution: match.institution,
        year: match.graduation_year,
      };
    }

    const { data, error } = await client
      .from(SUPABASE_TABLES.education)
      .insert({
        user_id: userId,
        degree,
        institution,
        graduation_year: year,
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to save education entry.');
    const row = data as EducationRow;
    return {
      id: row.id,
      userId: row.user_id,
      degree: row.degree,
      institution: row.institution,
      year: row.graduation_year,
    };
  },

  async deleteEducation(userId: string, id: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.education)
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  },

  async addExperience(
    userId: string,
    payload: { title: string; company: string; period: string; summary: string }
  ): Promise<ExperienceItem> {
    const client = requireSupabase();
    const title = payload.title.trim();
    const company = payload.company.trim();
    const period = payload.period.trim();
    const summary = payload.summary.trim();

    const { data: existingRows } = await client
      .from(SUPABASE_TABLES.experience)
      .select('*')
      .eq('user_id', userId);

    const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, ' ');
    const match = ((existingRows || []) as ExperienceRow[]).find(
      (r) =>
        norm(r.title) === norm(title) &&
        norm(r.company) === norm(company) &&
        norm(r.period) === norm(period)
    );

    if (match) {
      return {
        id: match.id,
        userId: match.user_id,
        title: match.title,
        company: match.company,
        period: match.period,
        summary: match.summary,
      };
    }

    const { data, error } = await client
      .from(SUPABASE_TABLES.experience)
      .insert({
        user_id: userId,
        title,
        company,
        period,
        summary,
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to save experience entry.');
    const row = data as ExperienceRow;
    return {
      id: row.id,
      userId: row.user_id,
      title: row.title,
      company: row.company,
      period: row.period,
      summary: row.summary,
    };
  },

  async deleteExperience(userId: string, id: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.experience)
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  },

  async addSkill(userId: string, name: string): Promise<void> {
    const client = requireSupabase();
    const clean = name.trim();
    if (!clean) return;

    const { data: existingRows } = await client
      .from(SUPABASE_TABLES.skills)
      .select('name')
      .eq('user_id', userId);

    const exists = ((existingRows || []) as Array<{ name: string }>).some(
      (r) => r.name.trim().toLowerCase() === clean.toLowerCase()
    );
    if (exists) return;

    const { error } = await client
      .from(SUPABASE_TABLES.skills)
      .insert({ user_id: userId, name: clean });
    if (error && !error.message.toLowerCase().includes('duplicate')) {
      throw new Error(error.message);
    }
  },

  async removeSkill(userId: string, name: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.skills)
      .delete()
      .eq('user_id', userId)
      .eq('name', name);
    if (error) throw new Error(error.message);
  },

  async toggleSaveJob(userId: string, jobId: string, isCurrentlySaved: boolean): Promise<void> {
    const client = requireSupabase();
    if (isCurrentlySaved) {
      const { error } = await client
        .from(SUPABASE_TABLES.savedJobs)
        .delete()
        .eq('user_id', userId)
        .eq('job_id', jobId);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await client
        .from(SUPABASE_TABLES.savedJobs)
        .insert({ user_id: userId, job_id: jobId });
      if (error && !error.message.toLowerCase().includes('duplicate')) {
        throw new Error(error.message);
      }
    }
  },

  async sendApplicationEmail(
    applicationId: string,
    retry = false
  ): Promise<{
    ok: boolean;
    applicationReference?: string;
    emailDeliveryStatus: EmailDeliveryStatus;
    emailDeliveryAttempts?: number;
    emailDeliveryError?: string;
    emailLastAttemptAt?: string;
    emailSentAt?: string;
    applicantConfirmationSent?: boolean;
  }> {
    const client = requireSupabase();
    const authHeaders = await getEdgeFunctionAuthHeaders(client);
    if (!authHeaders) {
      return {
        ok: false,
        emailDeliveryStatus: 'failed',
        emailDeliveryError: 'Your session expired. Sign in again to trigger email delivery.',
      };
    }

    const { data, error } = await client.functions.invoke('send-application-email', {
      body: { applicationId, retry },
      headers: authHeaders,
    });

    if (error) {
      const parsedError = await extractEdgeFunctionError(
        error,
        'send-application-email',
        'Email delivery service is unavailable.'
      );
      return {
        ok: false,
        emailDeliveryStatus: 'failed',
        emailDeliveryError: parsedError,
      };
    }

    const res = (data || {}) as {
      ok?: boolean;
      applicationReference?: string;
      emailDeliveryStatus?: EmailDeliveryStatus;
      emailDeliveryAttempts?: number;
      emailDeliveryError?: string;
      emailLastAttemptAt?: string;
      emailSentAt?: string;
      applicantConfirmationSent?: boolean;
      error?: string;
    };

    return {
      ok: Boolean(res.ok),
      applicationReference: res.applicationReference,
      emailDeliveryStatus: res.emailDeliveryStatus ?? (res.ok ? 'sent' : 'failed'),
      emailDeliveryAttempts: res.emailDeliveryAttempts,
      emailDeliveryError: res.emailDeliveryError ?? res.error,
      emailLastAttemptAt: res.emailLastAttemptAt,
      emailSentAt: res.emailSentAt,
      applicantConfirmationSent: res.applicantConfirmationSent,
    };
  },

  async submitApplication(payload: {
    jobId: string;
    seekerId: string;
    seekerName: string;
    seekerEmail: string;
    seekerPhone: string;
    seekerHeadline: string;
    seekerLocation: string;
    seekerSkills: string[];
    cvFileName: string;
    cvStoragePath?: string;
    coverNote?: string;
  }): Promise<JobApplication> {
    const client = requireSupabase();
    const { data, error } = await client
      .from(SUPABASE_TABLES.jobApplications)
      .insert({
        job_id: payload.jobId,
        seeker_id: payload.seekerId,
        seeker_name: payload.seekerName.trim(),
        seeker_email: payload.seekerEmail.trim().toLowerCase(),
        seeker_phone: payload.seekerPhone.trim(),
        seeker_headline: payload.seekerHeadline,
        seeker_location: payload.seekerLocation,
        seeker_skills: payload.seekerSkills,
        cv_file_name: payload.cvFileName,
        cv_storage_path: payload.cvStoragePath ?? null,
        cover_note: (payload.coverNote || '').trim(),
        status: 'submitted',
      })
      .select('*')
      .single();

    if (error || !data) {
      if (error?.message.toLowerCase().includes('unique')) {
        throw new Error('You have already submitted an application for this vacancy.');
      }
      throw new Error(error?.message || 'Unable to submit application.');
    }

    const created = mapApplication(data as ApplicationRow);

    // Trigger Resend Edge Function without rolling back the persisted DB record if email fails
    try {
      const emailOutcome = await this.sendApplicationEmail(created.id, false);
      return {
        ...created,
        applicationReference: emailOutcome.applicationReference || created.applicationReference,
        emailDeliveryStatus: emailOutcome.emailDeliveryStatus,
        emailDeliveryAttempts: emailOutcome.emailDeliveryAttempts ?? created.emailDeliveryAttempts,
        emailDeliveryError: emailOutcome.emailDeliveryError,
        emailLastAttemptAt: emailOutcome.emailLastAttemptAt,
        emailSentAt: emailOutcome.emailSentAt,
        applicantConfirmationSent: emailOutcome.applicantConfirmationSent ?? created.applicantConfirmationSent,
      };
    } catch (err) {
      return {
        ...created,
        emailDeliveryStatus: 'failed',
        emailDeliveryError:
          err instanceof Error ? err.message : 'Unable to reach email delivery service.',
      };
    }
  },

  async withdrawApplication(applicationId: string, seekerId: string): Promise<JobApplication> {
    const client = requireSupabase();
    const { data, error } = await client
      .from(SUPABASE_TABLES.jobApplications)
      .update({ status: 'withdrawn' })
      .eq('id', applicationId)
      .eq('seeker_id', seekerId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Unable to withdraw application.');
    }
    return mapApplication(data as ApplicationRow);
  },

  async createJobAlert(
    userId: string,
    payload: {
      title: string;
      keyword: string;
      location: string;
      category: string;
      sectorId?: string;
      subcategoryId?: string;
      frequency: 'Daily' | 'Weekly';
    }
  ): Promise<JobAlert> {
    const client = requireSupabase();
    const { data, error } = await client
      .from(SUPABASE_TABLES.jobAlerts)
      .insert({
        seeker_id: userId,
        title: payload.title.trim(),
        keyword: payload.keyword.trim(),
        location: payload.location,
        category: payload.category,
        ...(payload.sectorId ? { sector_id: payload.sectorId } : {}),
        ...(payload.subcategoryId ? { subcategory_id: payload.subcategoryId } : {}),
        frequency: payload.frequency,
        active: true,
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to create job alert.');
    const row = data as JobAlertRow;
    return {
      id: row.id,
      seekerId: row.seeker_id,
      title: row.title,
      keyword: row.keyword,
      location: row.location,
      category: row.category,
      sectorId: row.sector_id ?? undefined,
      subcategoryId: row.subcategory_id ?? undefined,
      frequency: row.frequency,
      active: row.active,
      createdAt: row.created_at.slice(0, 10),
    };
  },

  async toggleJobAlert(userId: string, alertId: string, nextActive: boolean): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.jobAlerts)
      .update({ active: nextActive })
      .eq('id', alertId)
      .eq('seeker_id', userId);
    if (error) throw new Error(error.message);
  },

  async deleteJobAlert(userId: string, alertId: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.jobAlerts)
      .delete()
      .eq('id', alertId)
      .eq('seeker_id', userId);
    if (error) throw new Error(error.message);
  },

  async reportJob(payload: {
    jobId: string;
    jobTitle: string;
    companyName: string;
    reportedByUserId: string;
    reportedByEmail: string;
    reason: string;
    details: string;
  }): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.from(SUPABASE_TABLES.reportedJobs).insert({
      job_id: payload.jobId,
      job_title: payload.jobTitle,
      company_name: payload.companyName,
      reported_by_user_id: payload.reportedByUserId,
      reported_by_email: payload.reportedByEmail,
      reason: payload.reason,
      details: payload.details.trim(),
      status: 'open',
    });
    if (error) throw new Error(error.message);
  },

  // =========================================================================
  // EMPLOYER WORKSPACE
  // =========================================================================
  async fetchEmployerWorkspace(userId: string): Promise<{
    company: Company | null;
    applications: JobApplication[];
    savedJobIds: string[];
    notifications: AppNotification[];
  }> {
    const client = requireSupabase();
    const [{ data: compData, error: compErr }, ownAppsRes, savedRes, notifications] =
      await Promise.all([
        client
          .from(SUPABASE_TABLES.companies)
          .select('*')
          .eq('owner_user_id', userId)
          .limit(1)
          .maybeSingle(),
        client
          .from(SUPABASE_TABLES.jobApplications)
          .select('*')
          .eq('seeker_id', userId)
          .order('created_at', { ascending: false }),
        client
          .from(SUPABASE_TABLES.savedJobs)
          .select('job_id')
          .eq('user_id', userId),
        this.fetchNotifications(userId),
      ]);

    if (compErr) throw new Error(compErr.message);

    const company = compData ? mapCompany(compData as CompanyRow) : null;
    const ownApps = ((ownAppsRes.data || []) as ApplicationRow[]).map(mapApplication);
    let companyApps: JobApplication[] = [];

    if (company) {
      const { data: compJobs } = await client
        .from(SUPABASE_TABLES.jobs)
        .select('id')
        .eq('company_id', company.id);

      const jobIds = ((compJobs || []) as Array<{ id: string }>).map((j) => j.id);
      if (jobIds.length > 0) {
        const { data: appsData, error: appsErr } = await client
          .from(SUPABASE_TABLES.jobApplications)
          .select('*')
          .in('job_id', jobIds)
          .order('created_at', { ascending: false });

        if (appsErr) throw new Error(appsErr.message);
        companyApps = ((appsData || []) as ApplicationRow[]).map(mapApplication);
      }
    }

    const mergedMap = new Map<string, JobApplication>();
    for (const app of [...companyApps, ...ownApps]) {
      if (!mergedMap.has(app.id)) {
        mergedMap.set(app.id, app);
      }
    }

    const savedJobIds = ((savedRes.data || []) as Array<{ job_id: string }>).map(
      (r) => r.job_id
    );

    return {
      company,
      applications: Array.from(mergedMap.values()),
      savedJobIds,
      notifications,
    };
  },

  async createOrUpdateCompany(
    userId: string,
    companyId: string | null,
    payload: {
      name: string;
      industry: string;
      sectorId?: string;
      location: string;
      size: string;
      foundedYear: number;
      website: string;
      email: string;
      phone: string;
      ursbNumber: string;
      summary: string;
      mission: string;
      benefits?: string[];
    }
  ): Promise<Company> {
    const client = requireSupabase();
    if (companyId) {
      const { data, error } = await client
        .from(SUPABASE_TABLES.companies)
        .update({
          name: payload.name.trim(),
          industry: payload.industry,
          ...(payload.sectorId !== undefined ? { sector_id: payload.sectorId || null } : {}),
          location: payload.location,
          size: payload.size,
          founded_year: payload.foundedYear,
          website: payload.website.trim(),
          email: payload.email.trim().toLowerCase(),
          phone: payload.phone.trim(),
          ursb_number: payload.ursbNumber.trim() || 'URSB-PENDING',
          summary: payload.summary.trim(),
          mission: payload.mission.trim(),
          ...(payload.benefits ? { benefits: payload.benefits } : {}),
        })
        .eq('id', companyId)
        .eq('owner_user_id', userId)
        .select('*')
        .single();

      if (error || !data) throw new Error(error?.message || 'Unable to update company profile.');
      return mapCompany(data as CompanyRow);
    }

    const slug = `${payload.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${userId.slice(0, 6)}`;
    const { data, error } = await client
      .from(SUPABASE_TABLES.companies)
      .insert({
        owner_user_id: userId,
        name: payload.name.trim(),
        slug,
        industry: payload.industry,
        ...(payload.sectorId ? { sector_id: payload.sectorId } : {}),
        location: payload.location,
        size: payload.size || '10–50 employees',
        founded_year: payload.foundedYear || 2022,
        website: payload.website.trim(),
        email: payload.email.trim().toLowerCase(),
        application_email: payload.email.trim().toLowerCase(),
        application_delivery_mode: 'both',
        phone: payload.phone.trim(),
        ursb_number: payload.ursbNumber.trim() || 'URSB-PENDING',
        verification_status: 'pending',
        summary: payload.summary.trim(),
        mission: payload.mission.trim(),
        benefits: payload.benefits ?? ['Competitive UGX compensation', 'Medical cover'],
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Unable to create company profile.');
    const created = mapCompany(data as CompanyRow);

    await client.from(SUPABASE_TABLES.subscriptions).insert({
      company_id: created.id,
      company_name: created.name,
      plan: 'Starter',
      monthly_fee_ugx: 0,
      job_slots_limit: 2,
      job_slots_used: 0,
      status: 'trial',
    });

    return created;
  },

  async uploadCompanyLogo(
    companyId: string,
    file: File
  ): Promise<{ logoUrl: string; logoStoragePath: string }> {
    const check = validateImageUploadFile(file);
    if (!check.valid) throw new Error(check.error || 'Invalid company logo.');

    const client = requireSupabase();
    const { data: authData, error: authErr } = await client.auth.getUser();
    if (authErr || !authData?.user) {
      throw new Error('Your session has expired. Please sign in again to upload your company logo.');
    }

    const storagePath = `${companyId}/${sanitizeStorageFileName(file.name, 'logo.png')}`;

    const { error: uploadErr } = await client.storage
      .from(STORAGE_BUCKETS.companyLogos)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type || 'image/png',
        upsert: false,
      });

    if (uploadErr) {
      if (/row-level security/i.test(uploadErr.message)) {
        throw new Error(
          'Storage permission blocked this upload. Run Supabase migration 012_fix_company_logo_storage_rls.sql in your SQL Editor and try again.'
        );
      }
      throw new Error(`Logo upload failed: ${uploadErr.message}`);
    }

    const { data: urlData } = client.storage
      .from(STORAGE_BUCKETS.companyLogos)
      .getPublicUrl(storagePath);

    const { data: updatedCompany, error: updateErr } = await client
      .from(SUPABASE_TABLES.companies)
      .update({
        logo_url: urlData.publicUrl,
        logo_storage_path: storagePath,
      })
      .eq('id', companyId)
      .select('id')
      .single();

    if (updateErr || !updatedCompany) {
      throw new Error(updateErr?.message || 'Unable to save logo to your company profile.');
    }

    return {
      logoUrl: urlData.publicUrl,
      logoStoragePath: storagePath,
    };
  },

  async submitCompanyForVerification(companyId: string, ursbNumber: string): Promise<Company> {
    const client = requireSupabase();
    const { data, error } = await client
      .from(SUPABASE_TABLES.companies)
      .update({
        ursb_number: ursbNumber.trim(),
        verification_status: 'pending',
      })
      .eq('id', companyId)
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Unable to submit for verification.');
    return mapCompany(data as CompanyRow);
  },

  async postJob(
    companyId: string,
    payload: {
      title: string;
      category: string;
      sectorId?: string;
      subcategoryId?: string;
      jobTitleId?: string;
      subcategoryName?: string;
      isCustomTitle?: boolean;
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
    }
  ): Promise<JobListing> {
    const client = requireSupabase();
    const salaryDisplay = formatSalaryRange(payload.salaryMinUgx, payload.salaryMaxUgx);

    const { data, error } = await client
      .from(SUPABASE_TABLES.jobs)
      .insert({
        company_id: companyId,
        title: payload.title.trim(),
        category: payload.category,
        sector_id: payload.sectorId ?? null,
        subcategory_id: payload.subcategoryId ?? null,
        job_title_id: payload.jobTitleId ?? null,
        subcategory_name: payload.subcategoryName ?? null,
        is_custom_title: Boolean(payload.isCustomTitle),
        location: payload.location,
        employment_type: payload.employmentType,
        salary_min_ugx: payload.salaryMinUgx,
        salary_max_ugx: payload.salaryMaxUgx,
        salary_display: salaryDisplay,
        experience_level: payload.experienceLevel.trim(),
        deadline: payload.deadline,
        summary: payload.summary.trim(),
        responsibilities: payload.responsibilities,
        requirements: payload.requirements,
        benefits: payload.benefits,
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Unable to post vacancy.');
    return mapJob(data as JobRow);
  },

  async updateJobStatus(jobId: string, status: JobApprovalStatus): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.jobs)
      .update({ approval_status: status })
      .eq('id', jobId);
    if (error) throw new Error(error.message);
  },

  async updateApplicationStatus(applicationId: string, status: ApplicationStatus): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.jobApplications)
      .update({ status })
      .eq('id', applicationId);
    if (error) throw new Error(error.message);
  },

  async updateEmployerEmailSettings(
    companyId: string,
    userId: string,
    payload: {
      applicationEmail: string;
      applicationDeliveryMode: ApplicationDeliveryMode;
    }
  ): Promise<Company> {
    const client = requireSupabase();
    const cleanEmail = payload.applicationEmail.trim().toLowerCase();
    const { data, error } = await client
      .from(SUPABASE_TABLES.companies)
      .update({
        application_email: cleanEmail,
        application_delivery_mode: payload.applicationDeliveryMode,
      })
      .eq('id', companyId)
      .eq('owner_user_id', userId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update application email settings.');
    }
    return mapCompany(data as CompanyRow);
  },

  async requestEmployerEmailVerification(
    companyId: string,
    email: string
  ): Promise<{ ok: boolean; message?: string; error?: string }> {
    const client = requireSupabase();
    const authHeaders = await getEdgeFunctionAuthHeaders(client);
    if (!authHeaders) {
      return {
        ok: false,
        error: 'Your session has expired. Please sign in again to verify your email.',
      };
    }

    const { data, error } = await client.functions.invoke('verify-employer-email', {
      body: { action: 'send_code', companyId, email: email.trim().toLowerCase() },
      headers: authHeaders,
    });
    if (error) {
      const parsedError = await extractEdgeFunctionError(
        error,
        'verify-employer-email',
        'Verification service unavailable.'
      );
      return { ok: false, error: parsedError };
    }
    const res = (data || {}) as { ok?: boolean; message?: string; error?: string };
    return {
      ok: Boolean(res.ok),
      message: res.message,
      error: res.error,
    };
  },

  async confirmEmployerEmailVerification(
    companyId: string,
    email: string,
    code: string
  ): Promise<{ ok: boolean; verifiedAt?: string; error?: string }> {
    const client = requireSupabase();
    const authHeaders = await getEdgeFunctionAuthHeaders(client);
    if (!authHeaders) {
      return {
        ok: false,
        error: 'Your session has expired. Please sign in again to confirm your verification code.',
      };
    }

    const { data, error } = await client.functions.invoke('verify-employer-email', {
      body: {
        action: 'confirm_code',
        companyId,
        email: email.trim().toLowerCase(),
        code: code.trim(),
      },
      headers: authHeaders,
    });
    if (error) {
      const parsedError = await extractEdgeFunctionError(
        error,
        'verify-employer-email',
        'Verification service unavailable.'
      );
      return { ok: false, error: parsedError };
    }
    const res = (data || {}) as { ok?: boolean; verifiedAt?: string; error?: string };
    return {
      ok: Boolean(res.ok),
      verifiedAt: res.verifiedAt,
      error: res.error,
    };
  },

  async fetchApplicationEmailLogs(applicationIds: string[]): Promise<ApplicationEmailLog[]> {
    if (applicationIds.length === 0) return [];
    const client = requireSupabase();
    const { data, error } = await client
      .from(SUPABASE_TABLES.applicationEmailLogs)
      .select('*')
      .in('application_id', applicationIds)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) return [];
    return (data as Array<{
      id: string;
      application_id: string;
      recipient_email: string;
      recipient_role: 'employer' | 'applicant';
      delivery_status: 'sent' | 'failed' | 'skipped';
      provider: string;
      provider_message_id: string | null;
      error_message: string | null;
      attempt_number: number;
      created_at: string;
    }>).map((r) => ({
      id: r.id,
      applicationId: r.application_id,
      recipientEmail: r.recipient_email,
      recipientRole: r.recipient_role,
      deliveryStatus: r.delivery_status,
      provider: r.provider,
      providerMessageId: r.provider_message_id ?? undefined,
      errorMessage: r.error_message ?? undefined,
      attemptNumber: Number(r.attempt_number ?? 1),
      createdAt: r.created_at,
    }));
  },

  // =========================================================================
  // ADMIN WORKSPACE
  // =========================================================================
  async fetchAdminWorkspace(adminUserId: string): Promise<{
    users: UserProfile[];
    companies: Company[];
    jobs: JobListing[];
    applications: JobApplication[];
    reportedJobs: ReportedJob[];
    subscriptions: EmployerSubscription[];
    invoices: BillingInvoice[];
    notifications: AppNotification[];
  }> {
    const client = requireSupabase();
    const [
      usersRes,
      companiesRes,
      jobsRes,
      appsRes,
      reportsRes,
      subsRes,
      invoicesRes,
      notifications,
    ] = await Promise.all([
      client
        .from(SUPABASE_TABLES.profiles)
        .select('*')
        .order('created_at', { ascending: false }),
      client
        .from(SUPABASE_TABLES.companies)
        .select('*')
        .order('created_at', { ascending: false }),
      client
        .from(SUPABASE_TABLES.jobs)
        .select('*')
        .order('created_at', { ascending: false }),
      client
        .from(SUPABASE_TABLES.jobApplications)
        .select('*')
        .order('created_at', { ascending: false }),
      client
        .from(SUPABASE_TABLES.reportedJobs)
        .select('*')
        .order('created_at', { ascending: false }),
      client
        .from(SUPABASE_TABLES.subscriptions)
        .select('*')
        .order('created_at', { ascending: false }),
      client
        .from(SUPABASE_TABLES.invoices)
        .select('*')
        .order('created_at', { ascending: false }),
      this.fetchNotifications(adminUserId),
    ]);

    return {
      users: ((usersRes.data || []) as SupabaseProfileRow[]).map(mapProfileRowToUser),
      companies: ((companiesRes.data || []) as CompanyRow[]).map(mapCompany),
      jobs: ((jobsRes.data || []) as JobRow[]).map(mapJob),
      applications: ((appsRes.data || []) as ApplicationRow[]).map(mapApplication),
      reportedJobs: ((reportsRes.data || []) as ReportedJobRow[]).map((r) => ({
        id: r.id,
        jobId: r.job_id,
        jobTitle: r.job_title,
        companyName: r.company_name,
        reportedByEmail: r.reported_by_email,
        reason: r.reason,
        details: r.details,
        status: r.status,
        reportedAt: r.created_at.slice(0, 10),
      })),
      subscriptions: ((subsRes.data || []) as SubscriptionRow[]).map((s) => ({
        id: s.id,
        companyId: s.company_id,
        companyName: s.company_name,
        plan: s.plan,
        monthlyFeeUgx: Number(s.monthly_fee_ugx),
        jobSlotsLimit: Number(s.job_slots_limit),
        jobSlotsUsed: Number(s.job_slots_used),
        status: s.status,
        renewalDate: String(s.renewal_date).slice(0, 10),
      })),
      invoices: ((invoicesRes.data || []) as InvoiceRow[]).map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoice_number,
        companyId: inv.company_id,
        companyName: inv.company_name,
        plan: inv.plan,
        amountUgx: Number(inv.amount_ugx),
        paymentChannel: inv.payment_channel,
        status: inv.status,
        issuedAt: String(inv.issued_at).slice(0, 10),
        dueDate: String(inv.due_date).slice(0, 10),
      })),
      notifications,
    };
  },

  async verifyEmployer(companyId: string, status: VerificationStatus): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.companies)
      .update({ verification_status: status })
      .eq('id', companyId);
    if (error) throw new Error(error.message);
  },

  async approveJob(jobId: string, status: JobApprovalStatus): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.jobs)
      .update({ approval_status: status })
      .eq('id', jobId);
    if (error) throw new Error(error.message);
  },

  async updateUserStatus(userId: string, status: AccountStatus): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.profiles)
      .update({ status })
      .eq('id', userId);
    if (error) throw new Error(error.message);
  },

  async resolveReport(
    reportId: string,
    action: 'dismiss' | 'remove_job',
    jobId?: string
  ): Promise<void> {
    const client = requireSupabase();
    const nextStatus = action === 'dismiss' ? 'dismissed' : 'resolved';
    const { error } = await client
      .from(SUPABASE_TABLES.reportedJobs)
      .update({ status: nextStatus })
      .eq('id', reportId);
    if (error) throw new Error(error.message);

    if (action === 'remove_job' && jobId) {
      const { error: jobErr } = await client
        .from(SUPABASE_TABLES.jobs)
        .update({ approval_status: 'rejected' })
        .eq('id', jobId);
      if (jobErr) throw new Error(jobErr.message);
    }
  },

  async updateSubscriptionPlan(subscriptionId: string, plan: SubscriptionPlanTier): Promise<void> {
    const client = requireSupabase();
    const planMeta: Record<SubscriptionPlanTier, { fee: number; slots: number }> = {
      Starter: { fee: 0, slots: 2 },
      Growth: { fee: 350000, slots: 10 },
      Enterprise: { fee: 1200000, slots: 30 },
    };
    const { error } = await client
      .from(SUPABASE_TABLES.subscriptions)
      .update({
        plan,
        monthly_fee_ugx: planMeta[plan].fee,
        job_slots_limit: planMeta[plan].slots,
        status: 'active',
      })
      .eq('id', subscriptionId);
    if (error) throw new Error(error.message);
  },

  async markInvoicePaid(invoiceId: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from(SUPABASE_TABLES.invoices)
      .update({ status: 'paid' })
      .eq('id', invoiceId);
    if (error) throw new Error(error.message);
  },

  // =========================================================================
  // ADMIN TAXONOMY MANAGEMENT (SECTORS, SUBCATEGORIES & JOB TITLES)
  // =========================================================================
  async createSector(payload: {
    name: string;
    sortOrder?: number;
    isActive?: boolean;
  }): Promise<Sector> {
    const client = requireSupabase();
    const cleanName = payload.name.trim();
    const slug = toTaxonomySlug(cleanName);
    const { data, error } = await client
      .from(SUPABASE_TABLES.sectors)
      .insert({
        name: cleanName,
        slug,
        sort_order: payload.sortOrder ?? 100,
        is_active: payload.isActive ?? true,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Unable to create sector.');
    return mapSector(data as SectorRow);
  },

  async updateSector(
    id: string,
    payload: { name?: string; sortOrder?: number; isActive?: boolean }
  ): Promise<Sector> {
    const client = requireSupabase();
    const updates: Record<string, unknown> = {};
    if (payload.name !== undefined) {
      const cleanName = payload.name.trim();
      updates.name = cleanName;
      updates.slug = toTaxonomySlug(cleanName);
    }
    if (payload.sortOrder !== undefined) updates.sort_order = payload.sortOrder;
    if (payload.isActive !== undefined) updates.is_active = payload.isActive;

    const { data, error } = await client
      .from(SUPABASE_TABLES.sectors)
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Unable to update sector.');
    return mapSector(data as SectorRow);
  },

  async deleteSector(id: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.from(SUPABASE_TABLES.sectors).delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async createSubcategory(payload: {
    sectorId: string;
    name: string;
    sortOrder?: number;
    isActive?: boolean;
  }): Promise<Subcategory> {
    const client = requireSupabase();
    const cleanName = payload.name.trim();
    const slug = toTaxonomySlug(cleanName);
    const { data, error } = await client
      .from(SUPABASE_TABLES.subcategories)
      .insert({
        sector_id: payload.sectorId,
        name: cleanName,
        slug,
        sort_order: payload.sortOrder ?? 100,
        is_active: payload.isActive ?? true,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Unable to create subcategory.');
    return mapSubcategory(data as SubcategoryRow);
  },

  async updateSubcategory(
    id: string,
    payload: { name?: string; sectorId?: string; sortOrder?: number; isActive?: boolean }
  ): Promise<Subcategory> {
    const client = requireSupabase();
    const updates: Record<string, unknown> = {};
    if (payload.name !== undefined) {
      const cleanName = payload.name.trim();
      updates.name = cleanName;
      updates.slug = toTaxonomySlug(cleanName);
    }
    if (payload.sectorId !== undefined) updates.sector_id = payload.sectorId;
    if (payload.sortOrder !== undefined) updates.sort_order = payload.sortOrder;
    if (payload.isActive !== undefined) updates.is_active = payload.isActive;

    const { data, error } = await client
      .from(SUPABASE_TABLES.subcategories)
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Unable to update subcategory.');
    return mapSubcategory(data as SubcategoryRow);
  },

  async deleteSubcategory(id: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.from(SUPABASE_TABLES.subcategories).delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async createJobTitle(payload: {
    subcategoryId: string;
    title: string;
    sortOrder?: number;
    isActive?: boolean;
  }): Promise<JobTitleOption> {
    const client = requireSupabase();
    const cleanTitle = payload.title.trim();
    const slug = toTaxonomySlug(cleanTitle);
    const { data, error } = await client
      .from(SUPABASE_TABLES.jobTitles)
      .insert({
        subcategory_id: payload.subcategoryId,
        title: cleanTitle,
        slug,
        sort_order: payload.sortOrder ?? 100,
        is_active: payload.isActive ?? true,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Unable to create job title.');
    return mapJobTitleOption(data as JobTitleRow);
  },

  async updateJobTitle(
    id: string,
    payload: { title?: string; subcategoryId?: string; sortOrder?: number; isActive?: boolean }
  ): Promise<JobTitleOption> {
    const client = requireSupabase();
    const updates: Record<string, unknown> = {};
    if (payload.title !== undefined) {
      const cleanTitle = payload.title.trim();
      updates.title = cleanTitle;
      updates.slug = toTaxonomySlug(cleanTitle);
    }
    if (payload.subcategoryId !== undefined) updates.subcategory_id = payload.subcategoryId;
    if (payload.sortOrder !== undefined) updates.sort_order = payload.sortOrder;
    if (payload.isActive !== undefined) updates.is_active = payload.isActive;

    const { data, error } = await client
      .from(SUPABASE_TABLES.jobTitles)
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Unable to update job title.');
    return mapJobTitleOption(data as JobTitleRow);
  },

  async deleteJobTitle(id: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.from(SUPABASE_TABLES.jobTitles).delete().eq('id', id);
    if (error) throw new Error(error.message);
  },
};
