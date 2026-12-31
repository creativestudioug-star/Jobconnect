import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  MailCheck,
  UserCheck,
} from 'lucide-react';
import { UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { SearchableCombobox } from '../components/SearchableCombobox';
import { BRAND } from '../config/brand';
import { BrandMark, BrandWordmark } from '../components/BrandMark';
import { ThemeToggle } from '../components/ThemeToggle';

type AuthAccountRole = 'job_seeker' | 'employer';

function readRoleFromQuery(): AuthAccountRole | null {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('role');
  if (param === 'job_seeker' || param === 'employer') return param;
  return null;
}

const AuthSaasFrame: React.FC<{
  children: React.ReactNode;
  backLabel?: string;
  backPath?: string;
}> = ({ children, backLabel = 'Account Selection', backPath = '/' }) => {
  const { navigate } = useApp();

  return (
    <div className="min-h-screen bg-[#F7F9F8] text-[#00182D] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#00182D] focus:text-[#00E879] focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>
      <header className="bg-white/90 backdrop-blur-xs border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 sm:gap-2.5 text-left min-w-0 shrink min-h-[40px]"
          >
            <BrandMark className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <BrandWordmark variant="dark" className="text-[15px] sm:text-lg truncate" />
          </button>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="hidden sm:inline-flex items-center px-2.5 py-2 text-sm font-medium text-slate-600 hover:text-[#00182D] min-h-[44px] whitespace-nowrap"
            >
              Find Jobs
            </button>
            <ThemeToggle variant="icon" />
            <button
              type="button"
              onClick={() => navigate(backPath)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 text-xs sm:text-sm font-medium text-[#00182D] min-h-[38px] sm:min-h-[44px] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{backLabel}</span>
              <span className="sm:hidden">Back</span>
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12 focus:outline-none"
      >
        <div className="w-full">{children}</div>
      </main>
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const {
    login,
    resendVerification,
    supabaseConfigured,
    navigate,
    currentPath,
    intendedAuthRole,
    setIntendedAuthRole,
  } = useApp();

  const [selectedRole, setSelectedRole] = useState<AuthAccountRole | null>(
    () => readRoleFromQuery() || intendedAuthRole
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const qRole = readRoleFromQuery();
    if (qRole) {
      setSelectedRole(qRole);
      setIntendedAuthRole(qRole);
    }
  }, [currentPath, setIntendedAuthRole]);

  const handleChooseRole = (role: AuthAccountRole) => {
    setSelectedRole(role);
    setIntendedAuthRole(role);
    setError('');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('role', role);
      window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) {
      setError('Please select Job Seeker or Employer before signing in.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    setError('');
    setNeedsVerification(false);
    try {
      const res = await login(email, password, selectedRole);
      if (!res.ok) {
        setError(res.error || 'Unable to sign in.');
        setNeedsVerification(Boolean(res.requiresEmailConfirmation));
        return;
      }

      if (res.role === 'admin') navigate('/dashboard/admin');
      else if (res.role === 'employer') navigate('/dashboard/employer');
      else navigate('/dashboard/seeker');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) return;
    setResending(true);
    try {
      await resendVerification(email);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthSaasFrame>
      <div className="max-w-md mx-auto space-y-5">
        {!supabaseConfigured && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Authentication Service Required</p>
              <p className="mt-0.5">
                Environment configuration is required to enable sign-in.
              </p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          <div className="text-center mb-5">
            <p className="type-eyebrow text-slate-500">
              Welcome back
            </p>
            <h1 className="type-auth-title text-[#00182D] mt-1">
              {selectedRole === 'employer'
                ? 'Employer Sign In'
                : selectedRole === 'job_seeker'
                  ? 'Job Seeker Sign In'
                  : `Sign in to ${BRAND.name}`}
            </h1>
            <p className="text-xs sm:text-sm font-normal text-slate-500 mt-1">
              {selectedRole === 'employer'
                ? 'Sign in with your Employer account to manage jobs and applicants.'
                : selectedRole === 'job_seeker'
                  ? 'Sign in with your Job Seeker account to apply and track roles.'
                  : 'Choose your account type and enter your credentials.'}
            </p>
          </div>

          {/* Account-Type Switcher */}
          <div
            className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F2F5F4] border border-slate-200/80 mb-5"
            role="group"
            aria-label="Account type"
          >
            <button
              type="button"
              aria-pressed={selectedRole === 'job_seeker'}
              onClick={() => handleChooseRole('job_seeker')}
              className={`cursor-pointer flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all min-h-[44px] ${
                selectedRole === 'job_seeker'
                  ? 'bg-[#00182D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#00182D]'
              }`}
            >
              <UserCheck
                className={`w-4 h-4 shrink-0 ${
                  selectedRole === 'job_seeker' ? 'text-[#00E879]' : 'text-slate-500'
                }`}
              />
              <span>Job Seeker</span>
            </button>

            <button
              type="button"
              aria-pressed={selectedRole === 'employer'}
              onClick={() => handleChooseRole('employer')}
              className={`cursor-pointer flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all min-h-[44px] ${
                selectedRole === 'employer'
                  ? 'bg-[#00182D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#00182D]'
              }`}
            >
              <Building2
                className={`w-4 h-4 shrink-0 ${
                  selectedRole === 'employer' ? 'text-[#00E879]' : 'text-slate-500'
                }`}
              />
              <span>Employer</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block type-label text-[#00182D] mb-1.5">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal text-[#00182D] focus:border-[#00182D] focus:outline-none min-h-[44px]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="type-label text-[#00182D]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-xs font-medium text-[#047857] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-11 text-sm text-[#00182D] focus:border-[#00182D] focus:outline-none min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#00182D]"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="space-y-2 rounded-xl bg-red-50 border border-red-200/80 px-3.5 py-2.5" role="alert">
                <p className="text-xs font-medium text-red-700">{error}</p>
                {needsVerification && (
                  <button
                    type="button"
                    disabled={resending}
                    onClick={handleResend}
                    className="text-xs font-semibold text-[#047857] hover:underline disabled:opacity-60"
                  >
                    {resending ? 'Sending verification email...' : 'Resend verification email'}
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#00182D] hover:bg-[#032542] disabled:opacity-60 text-white type-btn transition-colors min-h-[46px]"
            >
              {submitting
                ? 'Signing In...'
                : selectedRole === 'employer'
                  ? 'Sign In as Employer'
                  : selectedRole === 'job_seeker'
                    ? 'Sign In as Job Seeker'
                    : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-2">
            <p className="text-xs font-normal text-slate-600">New to {BRAND.name}?</p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setIntendedAuthRole('job_seeker');
                  navigate('/register/seeker');
                }}
                className="text-[#047857] hover:underline py-1"
              >
                Create Job Seeker Account
              </button>
              <span className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => {
                  setIntendedAuthRole('employer');
                  navigate('/register/employer');
                }}
                className="text-[#00182D] hover:underline py-1"
              >
                Register Employer
              </button>
            </div>
          </div>
        </div>
      </div>
    </AuthSaasFrame>
  );
};

interface RegisterPageProps {
  defaultRole?: AuthAccountRole;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ defaultRole }) => {
  const {
    registerSeeker,
    registerEmployer,
    resendVerification,
    navigate,
    intendedAuthRole,
    setIntendedAuthRole,
    sectors,
  } = useApp();

  const activeSectors = useMemo(() => sectors.filter((s) => s.isActive), [sectors]);
  const sectorOptions = useMemo(
    () => activeSectors.map((s) => ({ value: s.name, label: s.name })),
    [activeSectors]
  );

  const [accountType, setAccountType] = useState<AuthAccountRole>(
    () => defaultRole || readRoleFromQuery() || intendedAuthRole || 'job_seeker'
  );

  // Shared fields
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+256 ');
  const [location, setLocation] = useState('Kampala');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Job Seeker specific fields
  const [fullName, setFullName] = useState('');

  // Employer specific fields
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [industry, setIndustry] = useState<string>('');
  const [ursbNumber, setUrsbNumber] = useState('');

  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (defaultRole) {
      setAccountType(defaultRole);
      setIntendedAuthRole(defaultRole);
    }
  }, [defaultRole, setIntendedAuthRole]);

  useEffect(() => {
    if (activeSectors.length === 0) return;
    setIndustry((prev) => prev || activeSectors[0].name);
  }, [activeSectors]);

  const handleSwitchType = (nextType: AuthAccountRole) => {
    setAccountType(nextType);
    setIntendedAuthRole(nextType);
    setErrors({});
    setServerError('');
    const targetRoute = nextType === 'employer' ? '/register/employer' : '/register/seeker';
    if (window.location.pathname !== targetRoute) {
      window.history.replaceState({}, '', targetRoute);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};

    if (accountType === 'job_seeker') {
      if (fullName.trim().length < 3) next.fullName = 'Please enter your full name.';
    } else {
      if (companyName.trim().length < 2) next.companyName = 'Company name is required.';
      if (contactName.trim().length < 2) next.contactName = "Contact person's name is required.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = accountType === 'employer' ? 'Enter a valid work email.' : 'Enter a valid email address.';
    }
    if (phone.trim().length < 9) {
      next.phone = 'Enter a valid Ugandan phone number (+256...).';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (password !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptedTerms) {
      next.terms = 'Please accept the platform terms to continue.';
    }

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setErrors({});
    setServerError('');
    setSubmitting(true);
    try {
      const res =
        accountType === 'job_seeker'
          ? await registerSeeker({
              fullName,
              email,
              phone,
              location,
              preferredCategory: '',
              password,
            })
          : await registerEmployer({
              companyName,
              ursbNumber,
              industry,
              contactName,
              email,
              phone,
              location,
              password,
            });

      if (!res.ok) {
        setServerError(res.error || 'Unable to create account.');
        return;
      }
      if (res.requiresEmailConfirmation) {
        setVerificationSent(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (verificationSent) {
    return (
      <AuthSaasFrame backLabel="Sign In" backPath={`/login?role=${accountType}`}>
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-7 sm:p-8 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto">
              <MailCheck className="w-6 h-6" />
            </div>
            <h1 className="type-auth-title text-[#00182D]">
              {accountType === 'employer' ? 'Verify Your Work Email' : 'Verify Your Email'}
            </h1>
            <p className="type-support text-slate-600">
              We sent a {BRAND.name} confirmation link to <strong>{email}</strong>. Click the link
              in your inbox to activate your{' '}
              {accountType === 'employer'
                ? `Employer Dashboard for ${companyName}`
                : 'Job Seeker profile'}{' '}
              and sign in.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => navigate(`/login?role=${accountType}`)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#00182D] text-white type-btn min-h-[44px]"
              >
                Go to Sign In
              </button>
              <button
                type="button"
                disabled={resending}
                onClick={async () => {
                  setResending(true);
                  await resendVerification(email);
                  setResending(false);
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#00182D] disabled:opacity-60 min-h-[44px]"
              >
                {resending ? 'Sending...' : 'Resend Email'}
              </button>
            </div>
          </div>
        </div>
      </AuthSaasFrame>
    );
  }

  return (
    <AuthSaasFrame>
      <div className="max-w-lg mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          {/* Account-Type Switcher */}
          <div
            className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F2F5F4] border border-slate-200/80 mb-6"
            role="tablist"
            aria-label="Select account type"
          >
            <button
              type="button"
              role="tab"
              aria-selected={accountType === 'job_seeker'}
              onClick={() => handleSwitchType('job_seeker')}
              className={`cursor-pointer flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all min-h-[44px] ${
                accountType === 'job_seeker'
                  ? 'bg-[#00182D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#00182D]'
              }`}
            >
              <UserCheck
                className={`w-4 h-4 shrink-0 ${
                  accountType === 'job_seeker' ? 'text-[#00E879]' : 'text-slate-500'
                }`}
              />
              <span>Job Seeker</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={accountType === 'employer'}
              onClick={() => handleSwitchType('employer')}
              className={`cursor-pointer flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all min-h-[44px] ${
                accountType === 'employer'
                  ? 'bg-[#00182D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#00182D]'
              }`}
            >
              <Building2
                className={`w-4 h-4 shrink-0 ${
                  accountType === 'employer' ? 'text-[#00E879]' : 'text-slate-500'
                }`}
              />
              <span>Employer</span>
            </button>
          </div>

          <p className="type-eyebrow text-[#047857]">
            {accountType === 'job_seeker' ? 'Candidate Registration' : 'Employer Registration'}
          </p>
          <h1 className="type-auth-title text-[#00182D] mt-1">
            {accountType === 'job_seeker'
              ? `Create your ${BRAND.name} account`
              : `Register on ${BRAND.name}`}
          </h1>
          <p className="text-xs sm:text-sm font-normal text-slate-600 mt-1">
            {accountType === 'job_seeker'
              ? 'Build your profile, upload your CV, and apply to verified Ugandan employers.'
              : 'Post vacancies, manage applicants, and earn your Verified Ugandan Employer badge.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {accountType === 'job_seeker' ? (
              <div>
                <label htmlFor="r-fullname" className="block type-label text-[#00182D] mb-1.5">
                  Full Name
                </label>
                <input
                  id="r-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Catherine Namono"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                />
                {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="r-company" className="block type-label text-[#00182D] mb-1.5">
                    Company Name
                  </label>
                  <input
                    id="r-company"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Nile Agro Processors Ltd"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                  />
                  {errors.companyName && (
                    <p className="text-xs text-red-600 mt-1">{errors.companyName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="r-contact" className="block type-label text-[#00182D] mb-1.5">
                    Contact Person’s Name
                  </label>
                  <input
                    id="r-contact"
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Beatrice Kyomuhendo"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                  />
                  {errors.contactName && (
                    <p className="text-xs text-red-600 mt-1">{errors.contactName}</p>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="r-email" className="block type-label text-[#00182D] mb-1.5">
                  {accountType === 'employer' ? 'Work Email' : 'Email Address'}
                </label>
                <input
                  id="r-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={accountType === 'employer' ? 'hr@company.co.ug' : 'name@email.com'}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                />
                {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="r-phone" className="block type-label text-[#00182D] mb-1.5">
                  Phone Number
                </label>
                <input
                  id="r-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+256 772 000 000"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                />
                {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
              </div>
            </div>

            {accountType === 'job_seeker' ? (
              <div>
                <label htmlFor="r-loc" className="block type-label text-[#00182D] mb-1.5">
                  Current City
                </label>
                <select
                  id="r-loc"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#00182D] focus:outline-none min-h-[44px]"
                >
                  {UGANDA_LOCATIONS.filter((l) => l !== 'All Locations').map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="min-w-0">
                  <label htmlFor="r-ind" className="block type-label text-[#00182D] mb-1.5">
                    Primary Industry
                  </label>
                  <SearchableCombobox
                    id="r-ind"
                    options={sectorOptions}
                    value={industry}
                    onChange={setIndustry}
                    placeholder="Select industry sector"
                    searchPlaceholder="Search sectors..."
                    emptyMessage="No matching sectors"
                    ariaLabel="Primary Industry"
                  />
                </div>

                <div>
                  <label htmlFor="r-eloc" className="block type-label text-[#00182D] mb-1.5">
                    City
                  </label>
                  <select
                    id="r-eloc"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#00182D] focus:outline-none min-h-[44px]"
                  >
                    {UGANDA_LOCATIONS.filter(
                      (l) => l !== 'All Locations' && l !== 'Remote Uganda'
                    ).map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="r-ursb" className="block type-label text-[#00182D] mb-1.5">
                    URSB No. (Optional)
                  </label>
                  <input
                    id="r-ursb"
                    type="text"
                    value={ursbNumber}
                    onChange={(e) => setUrsbNumber(e.target.value)}
                    placeholder="URSB-800200..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="r-pass" className="block type-label text-[#00182D] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="r-pass"
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-11 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#00182D]"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
              </div>

              <div>
                <label htmlFor="r-confirm" className="block type-label text-[#00182D] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="r-confirm"
                    type={showConfirmPass ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-11 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass((p) => !p)}
                    aria-label={showConfirmPass ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#00182D]"
                  >
                    {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-red-600 mt-1">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs font-normal text-slate-600 pt-1 cursor-pointer leading-relaxed">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 accent-[#047857]"
              />
              <span>
                {accountType === 'job_seeker'
                  ? `I agree to ${BRAND.name}’s candidate terms and consent to verified employers viewing my submitted applications.`
                  : `I agree to ${BRAND.name}’s employer terms and confirm I am authorized to recruit for this organization.`}
              </span>
            </label>
            {errors.terms && <p className="text-xs text-red-600">{errors.terms}</p>}
            {serverError && (
              <p
                className="text-xs font-medium text-red-700 rounded-xl bg-red-50 border border-red-200/80 px-3.5 py-2.5"
                role="alert"
              >
                {serverError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-3 rounded-xl disabled:opacity-60 type-btn transition-colors min-h-[46px] ${
                accountType === 'job_seeker'
                  ? 'bg-[#00E879] hover:bg-[#00D16D] text-[#00182D]'
                  : 'bg-[#00182D] hover:bg-[#032542] text-white'
              }`}
            >
              {submitting
                ? 'Creating Account...'
                : accountType === 'job_seeker'
                  ? 'Create Job Seeker Account'
                  : 'Register Employer Account'}
            </button>
          </form>

          <p className="text-xs font-normal text-center text-slate-600 mt-6">
            Already registered?{' '}
            <button
              type="button"
              onClick={() => navigate(`/login?role=${accountType}`)}
              className="font-semibold text-[#00182D] hover:text-[#047857] hover:underline"
            >
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </AuthSaasFrame>
  );
};

export const SeekerRegisterPage: React.FC = () => <RegisterPage defaultRole="job_seeker" />;
export const EmployerRegisterPage: React.FC = () => <RegisterPage defaultRole="employer" />;

export const ForgotPasswordPage: React.FC = () => {
  const { requestPasswordReset, navigate } = useApp();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid registered email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email);
      if (!res.ok) {
        setError(res.error || 'Unable to send password reset email.');
        return;
      }
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSaasFrame backLabel="Sign In" backPath="/login">
      <div className="max-w-md mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h1 className="type-auth-title text-[#00182D]">Reset Link Sent</h1>
              <p className="type-support text-slate-600">
                If a {BRAND.name} account exists for <strong>{email}</strong>, password reset
                instructions have been dispatched to your inbox.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full py-3 rounded-xl bg-[#00182D] text-white type-btn min-h-[46px]"
              >
                Return to Sign In
              </button>
            </div>
          ) : (
            <>
              <p className="type-eyebrow text-slate-500">
                Account Recovery
              </p>
              <h1 className="type-auth-title text-[#00182D] mt-1">
                Reset Your Password
              </h1>
              <p className="text-xs sm:text-sm font-normal text-slate-600 mt-1">
                Enter your registered {BRAND.name} email address and we will send recovery
                instructions.
              </p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="fp-email" className="block type-label text-[#00182D] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="fp-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                  />
                  {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#00E879] hover:bg-[#00D16D] disabled:opacity-60 text-[#00182D] type-btn min-h-[46px]"
                >
                  {submitting ? 'Sending...' : 'Send Reset Instructions'}
                </button>
              </form>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="mt-5 w-full text-center text-xs font-medium text-slate-600 hover:text-[#00182D] min-h-[36px]"
              >
                Back to Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </AuthSaasFrame>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { completePasswordReset, currentUser, adminVerified, navigate } = useApp();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await completePasswordReset(newPassword);
      if (!res.ok) {
        setError(res.error || 'Unable to update password. Request a fresh recovery link.');
        return;
      }
      setCompleted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const targetAfterReset =
    currentUser?.role === 'admin' && adminVerified
      ? '/dashboard/admin'
      : currentUser?.role === 'employer'
        ? '/dashboard/employer'
        : currentUser
          ? '/dashboard/seeker'
          : '/login';

  return (
    <AuthSaasFrame backLabel="Sign In" backPath="/login">
      <div className="max-w-md mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          {completed ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h1 className="type-auth-title text-[#00182D]">
                Password Updated
              </h1>
              <p className="type-support text-slate-600">
                Your new password is active. Continue to your {BRAND.name} workspace.
              </p>
              <button
                type="button"
                onClick={() => navigate(targetAfterReset)}
                className="w-full py-3 rounded-xl bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn min-h-[46px]"
              >
                Continue
              </button>
            </div>
          ) : (
            <>
              <p className="type-eyebrow text-slate-500">
                Security Update
              </p>
              <h1 className="type-auth-title text-[#00182D] mt-1">
                Set New Password
              </h1>
              <p className="text-xs sm:text-sm font-normal text-slate-600 mt-1">
                Choose a strong new password (minimum 8 characters) for your {BRAND.name} account.
              </p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="rp-pass" className="block type-label text-[#00182D] mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="rp-pass"
                      type={showNewPass ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Minimum 8 characters"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-11 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass((p) => !p)}
                      aria-label={showNewPass ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#00182D]"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="rp-confirm"
                    className="block type-label text-[#00182D] mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      id="rp-confirm"
                      type={showConfirmPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Repeat new password"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-11 text-sm focus:border-[#00182D] focus:outline-none min-h-[44px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass((p) => !p)}
                      aria-label={showConfirmPass ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#00182D]"
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                {error && (
                  <p className="text-xs font-medium text-red-600" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#00182D] hover:bg-[#032542] disabled:opacity-60 text-white type-btn min-h-[46px]"
                >
                  {submitting ? 'Updating Password...' : 'Save New Password'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </AuthSaasFrame>
  );
};
