import {
  STORAGE_BUCKETS,
  SUPABASE_TABLES,
  requireSupabase,
  supabase,
} from '../lib/supabaseClient';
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

interface CompanyRow {
  id: string;
  owner_user_id: string;
  name: string;
  slug: string;
  industry: string;
  location: string;
  size: string;
  founded_year: number;
  website: string;
  email: string;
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
  created_at: string;
}

interface JobRow {
  id: string;
  company_id: string;
  title: string;
  category: string;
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
  benefits: string[];
  applicants_count: number;
  created_at: string;
}

interface ApplicationRow {
  id: string;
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

function mapCompany(row: CompanyRow): Company {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    name: row.name,
    slug: row.slug,
    industry: row.industry,
    location: row.location,
    size: row.size,
    foundedYear: Number(row.founded_year ?? 2022),
    website: row.website || '',
    email: row.email,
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
    createdAt: row.created_at.slice(0, 10),
  };
}

function mapJob(row: JobRow): JobListing {
  return {
    id: row.id,
    companyId: row.company_id,
    title: row.title,
    category: row.category,
    location: row.location,
    employmentType: row.employment_type,
    salaryMinUgx: Number(row.salary_min_ugx),
    salaryMaxUgx: Number(row.salary_max_ugx),
    salaryDisplay: row.salary_display,
    experienceLevel: row.experience_level,
    deadline: String(row.deadline).slice(0, 10),
    postedAt: formatPostedRelative(row.created_at),
    featured: Boolean(row.featured),
    approvalStatus: row.approval_status,
    summary: row.summary,
    responsibilities: Array.isArray(row.responsibilities) ? row.responsibilities : [],
    requirements: Array.isArray(row.requirements) ? row.requirements : [],
    benefits: Array.isArray(row.benefits) ? row.benefits : [],
    applicantsCount: Number(row.applicants_count ?? 0),
  };
}

function mapApplication(row: ApplicationRow): JobApplication {
  return {
    id: row.id,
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
    coverNote: row.cover_note,
    status: row.status,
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
    coverNote: string;
  }): Promise<JobApplication> {
    const client = requireSupabase();
    const { data, error } = await client
      .from(SUPABASE_TABLES.jobApplications)
      .insert({
        job_id: payload.jobId,
        seeker_id: payload.seekerId,
        seeker_name: payload.seekerName,
        seeker_email: payload.seekerEmail,
        seeker_phone: payload.seekerPhone,
        seeker_headline: payload.seekerHeadline,
        seeker_location: payload.seekerLocation,
        seeker_skills: payload.seekerSkills,
        cv_file_name: payload.cvFileName,
        cv_storage_path: payload.cvStoragePath ?? null,
        cover_note: payload.coverNote.trim(),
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

    return mapApplication(data as ApplicationRow);
  },

  async createJobAlert(
    userId: string,
    payload: {
      title: string;
      keyword: string;
      location: string;
      category: string;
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
    notifications: AppNotification[];
  }> {
    const client = requireSupabase();
    const { data: compData, error: compErr } = await client
      .from(SUPABASE_TABLES.companies)
      .select('*')
      .eq('owner_user_id', userId)
      .limit(1)
      .maybeSingle();

    if (compErr) throw new Error(compErr.message);

    const company = compData ? mapCompany(compData as CompanyRow) : null;
    let applications: JobApplication[] = [];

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
        applications = ((appsData || []) as ApplicationRow[]).map(mapApplication);
      }
    }

    const notifications = await this.fetchNotifications(userId);
    return { company, applications, notifications };
  },

  async createOrUpdateCompany(
    userId: string,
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
          location: payload.location,
          size: payload.size,
          founded_year: payload.foundedYear,
          website: payload.website.trim(),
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
        location: payload.location,
        size: payload.size || '10–50 employees',
        founded_year: payload.foundedYear || 2022,
        website: payload.website.trim(),
        email: payload.email.trim().toLowerCase(),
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
    const storagePath = `${companyId}/${sanitizeStorageFileName(file.name, 'logo.png')}`;

    const { error: uploadErr } = await client.storage
      .from(STORAGE_BUCKETS.companyLogos)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: true,
      });

    if (uploadErr) throw new Error(`Logo upload failed: ${uploadErr.message}`);

    const { data: urlData } = client.storage
      .from(STORAGE_BUCKETS.companyLogos)
      .getPublicUrl(storagePath);

    const { error: updateErr } = await client
      .from(SUPABASE_TABLES.companies)
      .update({
        logo_url: urlData.publicUrl,
        logo_storage_path: storagePath,
      })
      .eq('id', companyId);

    if (updateErr) throw new Error(updateErr.message);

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
};
