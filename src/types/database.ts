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
  | 'rejected'
  | 'withdrawn';

export type EmailDeliveryStatus = 'pending' | 'sent' | 'failed' | 'skipped';

export type ApplicationDeliveryMode = 'email' | 'dashboard' | 'both';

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
  cvFileName?: string;
  cvStoragePath?: string;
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

export interface Sector {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Subcategory {
  id: string;
  sectorId: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface JobTitleOption {
  id: string;
  subcategoryId: string;
  title: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Company {
  id: string;
  ownerUserId: string;
  name: string;
  slug: string;
  industry: string;
  sectorId?: string;
  location: string;
  size: string;
  foundedYear: number;
  website: string;
  email: string;
  applicationEmail?: string;
  applicationEmailVerified?: boolean;
  applicationEmailVerifiedAt?: string;
  applicationDeliveryMode?: ApplicationDeliveryMode;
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
  isSample?: boolean;
  createdAt: string;
}

export interface JobListing {
  id: string;
  companyId: string;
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
  salaryDisplay: string;
  experienceLevel: string;
  deadline: string;
  postedAt: string;
  postedDate: string;
  featured: boolean;
  approvalStatus: JobApprovalStatus;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  benefits: string[];
  applicationMethod?: string;
  applicantsCount: number;
  viewsCount: number;
  isSample?: boolean;
}

export interface JobApplication {
  id: string;
  applicationReference?: string;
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
  withdrawnAt?: string;
  emailDeliveryStatus?: EmailDeliveryStatus;
  emailDeliveryAttempts?: number;
  emailDeliveryError?: string;
  emailLastAttemptAt?: string;
  emailSentAt?: string;
  applicantConfirmationSent?: boolean;
  appliedAt: string;
  updatedAt: string;
}

export interface ApplicationEmailLog {
  id: string;
  applicationId: string;
  recipientEmail: string;
  recipientRole: 'employer' | 'applicant';
  deliveryStatus: 'sent' | 'failed' | 'skipped';
  provider: string;
  providerMessageId?: string;
  errorMessage?: string;
  attemptNumber: number;
  createdAt: string;
}

export interface JobAlert {
  id: string;
  seekerId: string;
  title: string;
  keyword: string;
  location: string;
  category: string;
  sectorId?: string;
  subcategoryId?: string;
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

export interface SocialChannelBannerConfig {
  enabled: boolean;
  heading: string;
  subheading: string;
  url: string;
}

export interface ChannelBannersSettings {
  intervalJobs: number;
  whatsapp: SocialChannelBannerConfig;
  telegram: SocialChannelBannerConfig;
  updatedAt?: string;
}

export type SupportTicketStatus = 'open' | 'answered' | 'closed';

export interface SupportReply {
  id: string;
  ticketId: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  senderEmail?: string;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketReference: string;
  userId?: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: SupportTicketStatus;
  replies: SupportReply[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupportTicketInput {
  userId?: string;
  name: string;
  email: string;
  topic: string;
  message: string;
}

