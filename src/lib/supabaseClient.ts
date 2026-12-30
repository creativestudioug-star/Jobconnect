import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfig {
  url: string | undefined;
  anonKey: string | undefined;
  isConfigured: boolean;
}

declare global {
  interface Window {
    __JOBCONNECT_ENV__?: {
      VITE_SUPABASE_URL?: string;
      VITE_SUPABASE_ANON_KEY?: string;
      VITE_BRAND_SUPPORT_EMAIL?: string;
      VITE_BRAND_EMPLOYER_EMAIL?: string;
    };
  }
}

const runtimeEnv = typeof window !== 'undefined' ? window.__JOBCONNECT_ENV__ : undefined;

const supabaseUrl = (
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) || runtimeEnv?.VITE_SUPABASE_URL
)?.trim();
const supabaseAnonKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  runtimeEnv?.VITE_SUPABASE_ANON_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    supabaseAnonKey.length > 20
);

export const supabaseConfig: SupabaseConfig = {
  url: supabaseUrl,
  anonKey: supabaseAnonKey,
  isConfigured: isSupabaseConfigured,
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const STORAGE_BUCKETS = {
  cvDocuments: 'cv-documents',
  profileImages: 'profile-images',
  companyLogos: 'company-logos',
  advertisements: 'advertisements',
} as const;

export const AD_STORAGE_BUCKET = STORAGE_BUCKETS.advertisements;

export const SUPABASE_TABLES = {
  profiles: 'profiles',
  companies: 'companies',
  jobs: 'jobs',
  sectors: 'sectors',
  subcategories: 'subcategories',
  jobTitles: 'job_titles',
  sectorJobCounts: 'sector_job_counts',
  jobApplications: 'job_applications',
  savedJobs: 'saved_jobs',
  education: 'education',
  experience: 'experience',
  skills: 'skills',
  advertisements: 'advertisements',
  advertisementAnalytics: 'advertisement_analytics',
  adSettings: 'ad_settings',
  notifications: 'notifications',
  jobAlerts: 'job_alerts',
  reportedJobs: 'reported_jobs',
  subscriptions: 'employer_subscriptions',
  invoices: 'billing_invoices',
  applicationEmailLogs: 'application_email_logs',
  supportTickets: 'support_tickets',
  supportTicketReplies: 'support_ticket_replies',
} as const;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
    );
  }
  return supabase;
}
