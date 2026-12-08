import { SUPABASE_TABLES, isSupabaseConfigured, requireSupabase, supabase } from '../lib/supabaseClient';
import { AccountStatus, SeekerProfile, UserProfile, UserRole } from '../types/database';
import { BRAND } from '../config/brand';

export interface SupabaseProfileRow {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  location: string;
  avatar_url: string | null;
  avatar_storage_path: string | null;
  headline: string;
  bio: string;
  preferred_category: string;
  years_experience: number;
  open_to_recruiters: boolean;
  cv_file_name: string | null;
  cv_file_size: string | null;
  cv_storage_path: string | null;
  cv_updated_at: string | null;
  email_alerts_enabled: boolean;
  weekly_digest_enabled: boolean;
  created_at: string;
}

export function mapProfileRowToUser(row: SupabaseProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone || '',
    role: row.role,
    status: row.status,
    location: row.location || 'Kampala',
    avatarUrl: row.avatar_url ?? undefined,
    avatarStoragePath: row.avatar_storage_path ?? undefined,
    cvFileName: row.cv_file_name ?? undefined,
    cvStoragePath: row.cv_storage_path ?? undefined,
    createdAt: row.created_at.slice(0, 10),
  };
}

export function mapProfileRowToSeeker(
  row: SupabaseProfileRow,
  skills: string[] = [],
  education: SeekerProfile['education'] = [],
  experience: SeekerProfile['experience'] = []
): SeekerProfile {
  return {
    ...mapProfileRowToUser(row),
    role: 'job_seeker',
    headline: row.headline || '',
    bio: row.bio || '',
    preferredCategory: row.preferred_category || '',
    skills,
    yearsExperience: Number(row.years_experience ?? 0),
    openToRecruiters: Boolean(row.open_to_recruiters),
    cvFileName: row.cv_file_name ?? undefined,
    cvFileSize: row.cv_file_size ?? undefined,
    cvStoragePath: row.cv_storage_path ?? undefined,
    cvUpdatedAt: row.cv_updated_at ? row.cv_updated_at.slice(0, 10) : undefined,
    education,
    experience,
    emailAlertsEnabled: Boolean(row.email_alerts_enabled),
    weeklyDigestEnabled: Boolean(row.weekly_digest_enabled),
  };
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  role?: UserRole;
  user?: UserProfile;
  requiresEmailConfirmation?: boolean;
}

export const authService = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  async fetchProfileById(userId: string): Promise<SupabaseProfileRow | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from(SUPABASE_TABLES.profiles)
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return null;
    return data as SupabaseProfileRow;
  },

  async verifyAdminAccess(): Promise<boolean> {
    if (!supabase) return false;
    const { data, error } = await supabase.rpc('verify_admin_access');
    if (!error) {
      return Boolean(data);
    }

    // Graceful fallback if migration 006 has not been applied yet in Supabase:
    // rely strictly on the server-side profile role without hardcoding any email in frontend code.
    const msg = (error.message || '').toLowerCase();
    const missingRpc =
      error.code === '42883' ||
      error.code === 'PGRST202' ||
      msg.includes('could not find the function') ||
      msg.includes('verify_admin_access');

    if (!missingRpc) {
      return false;
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return false;
    const profile = await this.fetchProfileById(userData.user.id);
    return Boolean(profile && profile.role === 'admin' && profile.status === 'active');
  },

  async signIn(email: string, password: string): Promise<AuthActionResult> {
    if (!supabase) {
      return {
        ok: false,
        error:
          'Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      const msg = error.message || 'Unable to sign in.';
      const unconfirmed = msg.toLowerCase().includes('email not confirmed');
      return {
        ok: false,
        error: unconfirmed
          ? 'Please verify your email address before signing in. Check your inbox or resend the verification link.'
          : msg,
        requiresEmailConfirmation: unconfirmed,
      };
    }

    if (!data.user) {
      return { ok: false, error: 'Authentication failed. Please try again.' };
    }

    const profileRow = await this.fetchProfileById(data.user.id);
    if (!profileRow) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error:
          'Your user profile could not be loaded. Ensure database migrations have been executed in Supabase.',
      };
    }

    if (profileRow.status === 'suspended') {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: `This account has been suspended by an administrator. Contact ${BRAND.supportEmail}.`,
      };
    }

    const user = mapProfileRowToUser(profileRow);
    return {
      ok: true,
      role: user.role,
      user,
    };
  },

  async signUpSeeker(payload: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    preferredCategory: string;
    password: string;
  }): Promise<AuthActionResult> {
    if (!supabase) {
      return {
        ok: false,
        error:
          'Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          role: 'job_seeker',
          full_name: payload.fullName.trim(),
          phone: payload.phone.trim(),
          location: payload.location,
          preferred_category: payload.preferredCategory,
        },
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (!data.session) {
      return {
        ok: true,
        role: 'job_seeker',
        requiresEmailConfirmation: true,
      };
    }

    const profileRow = data.user ? await this.fetchProfileById(data.user.id) : null;
    return {
      ok: true,
      role: profileRow?.role ?? 'job_seeker',
      user: profileRow ? mapProfileRowToUser(profileRow) : undefined,
      requiresEmailConfirmation: false,
    };
  },

  async signUpEmployer(payload: {
    companyName: string;
    ursbNumber: string;
    industry: string;
    contactName: string;
    email: string;
    phone: string;
    location: string;
    password: string;
  }): Promise<AuthActionResult> {
    if (!supabase) {
      return {
        ok: false,
        error:
          'Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          role: 'employer',
          full_name: payload.contactName.trim(),
          phone: payload.phone.trim(),
          location: payload.location,
          company_name: payload.companyName.trim(),
          ursb_number: payload.ursbNumber.trim() || 'URSB-PENDING',
          industry: payload.industry,
        },
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (!data.session) {
      return {
        ok: true,
        role: 'employer',
        requiresEmailConfirmation: true,
      };
    }

    const profileRow = data.user ? await this.fetchProfileById(data.user.id) : null;
    return {
      ok: true,
      role: profileRow?.role ?? 'employer',
      user: profileRow ? mapProfileRowToUser(profileRow) : undefined,
      requiresEmailConfirmation: false,
    };
  },

  async resendVerificationEmail(email: string): Promise<{ ok: boolean; error?: string }> {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async requestPasswordReset(email: string): Promise<{ ok: boolean; error?: string }> {
    if (!supabase) {
      return {
        ok: false,
        error:
          'Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async updatePassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
    const client = requireSupabase();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    await supabase.auth.signOut();
  },
};
