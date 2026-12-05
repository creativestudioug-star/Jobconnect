/**
 * Normalized database schema types aligned 1:1 with Supabase PostgreSQL tables
 * and Row-Level Security (RLS) policies.
 */

export type UserRole = 'job_seeker' | 'employer' | 'admin';

export type AccountStatus = 'active' | 'pending' | 'suspended';

export type VerificationStatus = 'verified' | 'pending' | 'rejected';

export type EmploymentType =
  | 'Full-time'
  | 'Part-time'
  | 'Contract'
  | 'Internship'
  | 'Remote';

export type JobApprovalStatus = 'approved' | 'pending' | 'paused' | 'closed' | 'rejected';

export type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'shortlisted'
  | 'interview'
  | 'rejected';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  location: string;
  avatarUrl?: string;
  avatarStoragePath?: string;
  createdAt: string;
}

export interface ExperienceItem {
  id: string;
  userId?: string;
  title: string;
  company: string;
  period: string;
  summary: string;
}

export interface EducationItem {
  id: string;
  userId?: string;
  degree: string;
  institution: string;
  year: string;
}

export interface SkillItem {
  id: string;
  userId?: string;
  name: string;
}

export interface SeekerProfile extends UserProfile {
  role: 'job_seeker';
  headline: string;
  bio: string;
  preferredCategory: string;
  skills: string[];
  yearsExperience: number;
  openToRecruiters: boolean;
  cvFileName?: string;
  cvFileSize?: string;
  cvStoragePath?: string;
  cvUpdatedAt?: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  emailAlertsEnabled: boolean;
  weeklyDigestEnabled: boolean;
}

export interface Company {
  id: string;
  ownerUserId: string;
  name: string;
  slug: string;
  industry: string;
  location: string;
  size: string;
  foundedYear: number;
  website: string;
  email: string;
  phone: string;
  ursbNumber: string;
  verificationStatus: VerificationStatus;
  logoKey: string;
  logoUrl?: string;
  logoStoragePath?: string;
  brandColor: string;
  summary: string;
  mission: string;
  benefits: string[];
  createdAt: string;
}

export interface JobListing {
  id: string;
  companyId: string;
  title: string;
  category: string;
  location: string;
  employmentType: EmploymentType;
  salaryMinUgx: number;
  salaryMaxUgx: number;
  salaryDisplay: string;
  experienceLevel: string;
  deadline: string;
  postedAt: string;
  featured: boolean;
  approvalStatus: JobApprovalStatus;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  applicantsCount: number;
}

export interface JobApplication {
  id: string;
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
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
}

export interface JobAlert {
  id: string;
  seekerId: string;
  title: string;
  keyword: string;
  location: string;
  category: string;
  frequency: 'Daily' | 'Weekly';
  active: boolean;
  createdAt: string;
}

export interface ReportedJob {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  reportedByEmail: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  reportedAt: string;
}

export type SubscriptionPlanTier = 'Starter' | 'Growth' | 'Enterprise';

export interface EmployerSubscription {
  id: string;
  companyId: string;
  companyName: string;
  plan: SubscriptionPlanTier;
  monthlyFeeUgx: number;
  jobSlotsLimit: number;
  jobSlotsUsed: number;
  status: 'active' | 'trial' | 'past_due';
  renewalDate: string;
}

export interface BillingInvoice {
  id: string;
  invoiceNumber: string;
  companyId: string;
  companyName: string;
  plan: SubscriptionPlanTier;
  amountUgx: number;
  paymentChannel: 'MTN MoMo Business' | 'Airtel Money' | 'Bank EFT (Stanbic)';
  status: 'paid' | 'pending_verification' | 'overdue';
  issuedAt: string;
  dueDate: string;
}

export interface CareerArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  author: string;
  authorRole: string;
  publishedAt: string;
  readTime: string;
  excerpt: string;
  imageUrl: string;
  content: string[];
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'application' | 'verification' | 'job_alert' | 'system';
  read: boolean;
  linkPath?: string;
  createdAt: string;
}

export type AdPlacement =
  | 'interstitial'
  | 'homepage_banner'
  | 'sidebar'
  | 'in_feed'
  | 'sponsored_job'
  | 'career_news';

export type AdDeviceTarget = 'desktop' | 'mobile' | 'both';

export type AdStatus = 'active' | 'paused' | 'archived' | 'draft';

export type AdMediaType = 'image' | 'video';

export type AdTargetPage =
  | 'all'
  | 'home'
  | 'jobs'
  | 'job_details'
  | 'companies'
  | 'career_advice'
  | 'about'
  | 'contact';

export interface Advertisement {
  id: string;
  advertiserName: string;
  title: string;
  description: string;
  destinationUrl: string;
  imageUrl: string;
  imageStoragePath?: string;
  posterUrl?: string;
  posterStoragePath?: string;
  mediaType: AdMediaType;
  durationSeconds?: number;
  ctaLabel: string;
  priority: number;
  maxImpressionsPerDay: number;
  targetPages: AdTargetPage[];
  placement: AdPlacement;
  deviceTarget: AdDeviceTarget;
  status: AdStatus;
  startsAt: string;
  expiresAt: string;
  impressionsCount: number;
  clicksCount: number;
  createdAt: string;
  updatedAt: string;
}

export type AdvertisementInput = Omit<
  Advertisement,
  'id' | 'impressionsCount' | 'clicksCount' | 'createdAt' | 'updatedAt'
>;

export interface AdDisplaySettings {
  initialDelaySeconds: number;
  repeatIntervalSeconds: number;
  adsEnabled: boolean;
  updatedAt?: string;
}

export interface AdAnalyticsEvent {
  id: string;
  advertisementId: string;
  eventType: 'impression' | 'click';
  placement: AdPlacement;
  deviceType: 'desktop' | 'mobile';
  pagePath?: string;
  occurredAt: string;
}
