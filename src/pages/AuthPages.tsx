import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  MailCheck,
  User,
  UserCheck,
} from 'lucide-react';
import { JOB_CATEGORIES, UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { BrandMark } from '../components/BrandMark';

type AuthAccountRole = 'job_seeker' | 'employer';

function readRoleFromQuery(): AuthAccountRole | null {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('role');
  if (param === 'job_seeker' || param === 'employer') return param;
  return null;
}

export const LoginPage: React.FC = () => {
  const {
    login,
    resendVerification,
    supabaseConfigured,
    navigate,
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
    } else if (intendedAuthRole && !selectedRole) {
      setSelectedRole(intendedAuthRole);
    }
  }, [intendedAuthRole, selectedRole, setIntendedAuthRole]);

  const handleChooseRole = (role: AuthAccountRole) => {
    setSelectedRole(role);
    setIntendedAuthRole(role);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) {
      setError('Select Continue as Job Seeker or Continue as Employer before signing in.');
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
      const res = await login(email, password);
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {!supabaseConfigured && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Supabase Environment Variables Required</p>
            <p className="mt-0.5">
              Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in your environment and run
              the SQL migrations in <code className="font-mono">supabase/migrations/</code> to
              enable authentication and database persistence.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-7 sm:p-9 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2.5">
              <BrandMark className="w-8 h-8" />
              <span className="font-display text-lg font-bold text-[#00182D]">JobConnect</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#00182D]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Account selection
            </button>
          </div>

          <h1 className="font-display text-2xl font-bold text-[#00182D]">
            Sign in to Your Account
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Select your account type below, then enter your credentials to access your dashboard.
          </p>

          {/* Mandatory Role Selector */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Account type">
            <button
              type="button"
              onClick={() => handleChooseRole('job_seeker')}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                selectedRole === 'job_seeker'
                  ? 'border-[#00182D] bg-[#00182D] text-white shadow-xs'
                  : 'border-slate-200 bg-[#F3F6F8] text-[#00182D] hover:border-slate-300'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  selectedRole === 'job_seeker'
                    ? 'bg-[#00E879] text-[#00182D]'
                    : 'bg-white text-[#047857]'
                }`}
              >
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight">Continue as Job Seeker</p>
                <p
                  className={`text-[11px] mt-0.5 truncate ${
                    selectedRole === 'job_seeker' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Applications & saved roles
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleChooseRole('employer')}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                selectedRole === 'employer'
                  ? 'border-[#00182D] bg-[#00182D] text-white shadow-xs'
                  : 'border-slate-200 bg-[#F3F6F8] text-[#00182D] hover:border-slate-300'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  selectedRole === 'employer'
                    ? 'bg-[#00E879] text-[#00182D]'
                    : 'bg-white text-[#00182D]'
                }`}
              >
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight">Continue as Employer</p>
                <p
                  className={`text-[11px] mt-0.5 truncate ${
                    selectedRole === 'employer' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Vacancies & candidate CVs
                </p>
              </div>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-[#00182D] mb-1.5">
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
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#047857] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="text-sm font-semibold text-[#00182D]">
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
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-[#00182D] focus:border-[#047857] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#00182D]"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="space-y-2" role="alert">
                <p className="text-xs font-medium text-red-600">{error}</p>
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
              className="w-full py-3 rounded-lg bg-[#00182D] hover:bg-[#032542] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
            <span>New to JobConnect?</span>
            <div className="flex items-center gap-4 font-semibold">
              <button
                type="button"
                onClick={() => {
                  setIntendedAuthRole('job_seeker');
                  navigate('/register/seeker');
                }}
                className="text-[#047857] hover:underline"
              >
                Job Seeker Sign Up
              </button>
              <button
                type="button"
                onClick={() => {
                  setIntendedAuthRole('employer');
                  navigate('/register/employer');
                }}
                className="text-[#00182D] hover:underline"
              >
                Employer Sign Up
              </button>
            </div>
          </div>
        </div>

        {/* Role & Security Guidance Panel */}
        <div className="lg:col-span-5 bg-[#00182D] text-white rounded-2xl p-7 space-y-5 border border-[#032542]">
          <div>
            <p className="text-xs font-bold text-[#00E879] uppercase tracking-wider">
              Verified Access
            </p>
            <h2 className="font-display text-xl font-bold mt-1">Role-Based Workspaces</h2>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              Sign in with your verified email and password. JobConnect routes you directly to your
              authorized workspace.
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-[#032542] border border-white/10 flex items-start gap-3">
              <User className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Job Seeker Dashboard</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Private CV storage, saved vacancies, application tracking, and custom job alerts.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#032542] border border-white/10 flex items-start gap-3">
              <Briefcase className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Employer Dashboard</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  URSB verification, vacancy publishing, candidate shortlisting, and secure CV access.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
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
  } = useApp();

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
  const [preferredCategory, setPreferredCategory] = useState<string>(JOB_CATEGORIES[0]);

  // Employer specific fields
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [industry, setIndustry] = useState<string>(JOB_CATEGORIES[0]);
  const [ursbNumber, setUrsbNumber] = useState('');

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
              preferredCategory,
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
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 shadow-xs">
          <MailCheck className="w-12 h-12 text-[#047857] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#00182D]">
            {accountType === 'employer' ? 'Verify Your Work Email' : 'Verify Your Email'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            We sent a confirmation link to <strong>{email}</strong>. Click the link in your inbox
            to activate your{' '}
            {accountType === 'employer' ? `Employer Dashboard for ${companyName}` : 'Job Seeker profile'}{' '}
            and sign in.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => navigate(`/login?role=${accountType}`)}
              className="px-5 py-2.5 rounded-lg bg-[#00182D] text-white text-sm font-semibold"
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
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#00182D] disabled:opacity-60"
            >
              {resending ? 'Sending...' : 'Resend Email'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="bg-white rounded-2xl border border-slate-200 p-7 sm:p-9 shadow-xs">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2">
            <BrandMark className="w-7 h-7" />
            <span className="font-display text-base font-bold text-[#00182D]">JobConnect</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#00182D]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
        </div>

        {/* Account-Type Switcher at Top of Registration Form */}
        <div
          className="grid grid-cols-2 gap-2 p-1.5 rounded-xl bg-[#EAF0F4] border border-slate-200 mb-6"
          role="tablist"
          aria-label="Select account type"
        >
          <button
            type="button"
            role="tab"
            aria-selected={accountType === 'job_seeker'}
            onClick={() => handleSwitchType('job_seeker')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all ${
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
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all ${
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

        <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
          {accountType === 'job_seeker' ? 'Candidate Registration' : 'Employer Registration'}
        </p>
        <h1 className="font-display text-2xl font-bold text-[#00182D] mt-1">
          {accountType === 'job_seeker'
            ? 'Create Your Job Seeker Account'
            : 'Register Your Organization'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {accountType === 'job_seeker'
            ? 'Build your profile, upload your CV, and apply to verified Ugandan employers.'
            : 'Post vacancies, manage applicants, and earn your Verified Ugandan Employer badge.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {accountType === 'job_seeker' ? (
            <div>
              <label htmlFor="r-fullname" className="block text-sm font-semibold text-[#00182D] mb-1">
                Full Name
              </label>
              <input
                id="r-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Catherine Namono"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="r-company" className="block text-sm font-semibold text-[#00182D] mb-1">
                  Company Name
                </label>
                <input
                  id="r-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Nile Agro Processors Ltd"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                />
                {errors.companyName && (
                  <p className="text-xs text-red-600 mt-1">{errors.companyName}</p>
                )}
              </div>

              <div>
                <label htmlFor="r-contact" className="block text-sm font-semibold text-[#00182D] mb-1">
                  Contact Person’s Name
                </label>
                <input
                  id="r-contact"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="e.g. Beatrice Kyomuhendo"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                />
                {errors.contactName && (
                  <p className="text-xs text-red-600 mt-1">{errors.contactName}</p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="r-email" className="block text-sm font-semibold text-[#00182D] mb-1">
                {accountType === 'employer' ? 'Work Email' : 'Email Address'}
              </label>
              <input
                id="r-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={accountType === 'employer' ? 'hr@company.co.ug' : 'name@email.com'}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="r-phone" className="block text-sm font-semibold text-[#00182D] mb-1">
                Phone Number
              </label>
              <input
                id="r-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+256 772 000 000"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
            </div>
          </div>

          {accountType === 'job_seeker' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="r-loc" className="block text-sm font-semibold text-[#00182D] mb-1">
                  Current City
                </label>
                <select
                  id="r-loc"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#047857] focus:outline-none"
                >
                  {UGANDA_LOCATIONS.filter((l) => l !== 'All Locations').map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="r-cat" className="block text-sm font-semibold text-[#00182D] mb-1">
                  Primary Field
                </label>
                <select
                  id="r-cat"
                  value={preferredCategory}
                  onChange={(e) => setPreferredCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#047857] focus:outline-none"
                >
                  {JOB_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="r-ind" className="block text-sm font-semibold text-[#00182D] mb-1">
                  Primary Industry
                </label>
                <select
                  id="r-ind"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#047857] focus:outline-none"
                >
                  {JOB_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="r-eloc" className="block text-sm font-semibold text-[#00182D] mb-1">
                  City
                </label>
                <select
                  id="r-eloc"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#047857] focus:outline-none"
                >
                  {UGANDA_LOCATIONS.filter((l) => l !== 'All Locations' && l !== 'Remote Uganda').map(
                    (l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="r-ursb" className="block text-sm font-semibold text-[#00182D] mb-1">
                  URSB No. (Optional)
                </label>
                <input
                  id="r-ursb"
                  type="text"
                  value={ursbNumber}
                  onChange={(e) => setUrsbNumber(e.target.value)}
                  placeholder="URSB-800200..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#047857] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="r-pass" className="block text-sm font-semibold text-[#00182D] mb-1">
                Password
              </label>
              <input
                id="r-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
            </div>

            <div>
              <label htmlFor="r-confirm" className="block text-sm font-semibold text-[#00182D] mb-1">
                Confirm Password
              </label>
              <input
                id="r-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="text-xs text-red-600 mt-1">{errors.confirmPassword}</p>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-600 pt-1">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-[#047857]"
            />
            <span>
              {accountType === 'job_seeker'
                ? 'I agree to JobConnect’s candidate terms and consent to verified employers viewing my submitted applications.'
                : 'I agree to JobConnect’s employer terms and confirm I am authorized to recruit for this organization.'}
            </span>
          </label>
          {errors.terms && <p className="text-xs text-red-600">{errors.terms}</p>}
          {serverError && (
            <p className="text-xs font-medium text-red-600" role="alert">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-3 rounded-lg disabled:opacity-60 text-sm font-bold transition-colors ${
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

        <p className="text-xs text-center text-slate-600 mt-6">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => navigate(`/login?role=${accountType}`)}
            className="font-semibold text-[#00182D] hover:underline"
          >
            Sign in here
          </button>
        </p>
      </div>
    </div>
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
    <div className="max-w-md mx-auto px-4 sm:px-6 py-10 sm:py-12">
      <div className="bg-white rounded-2xl border border-slate-200 p-7 sm:p-8 shadow-xs">
        {sent ? (
          <div className="text-center space-y-4">
            <CheckCircle2 className="w-11 h-11 text-[#047857] mx-auto" />
            <h1 className="font-display text-2xl font-bold text-[#00182D]">Reset Link Sent</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              If an account exists for <strong>{email}</strong>, password reset instructions have
              been dispatched to your inbox.
            </p>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-2.5 rounded-lg bg-[#00182D] text-white text-sm font-semibold"
            >
              Return to Sign In
            </button>
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold text-[#00182D]">Reset Your Password</h1>
            <p className="text-sm text-slate-600 mt-1">
              Enter your registered email address and we will send recovery instructions.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="fp-email" className="block text-sm font-semibold text-[#00182D] mb-1.5">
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                />
                {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] disabled:opacity-60 text-[#00182D] text-sm font-bold"
              >
                {submitting ? 'Sending...' : 'Send Reset Instructions'}
              </button>
            </form>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="mt-5 w-full text-center text-xs font-semibold text-slate-600 hover:text-[#00182D]"
            >
              Back to Sign In
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { completePasswordReset, currentUser, adminVerified, navigate } = useApp();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
    <div className="max-w-md mx-auto px-4 sm:px-6 py-10 sm:py-12">
      <div className="bg-white rounded-2xl border border-slate-200 p-7 sm:p-8 shadow-xs">
        {completed ? (
          <div className="text-center space-y-4">
            <CheckCircle2 className="w-11 h-11 text-[#047857] mx-auto" />
            <h1 className="font-display text-2xl font-bold text-[#00182D]">Password Updated</h1>
            <p className="text-sm text-slate-600">
              Your new password is active. Continue to your workspace.
            </p>
            <button
              type="button"
              onClick={() => navigate(targetAfterReset)}
              className="w-full py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold"
            >
              Continue
            </button>
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold text-[#00182D]">Set New Password</h1>
            <p className="text-sm text-slate-600 mt-1">
              Choose a strong new password (minimum 8 characters) for your JobConnect account.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="rp-pass" className="block text-sm font-semibold text-[#00182D] mb-1.5">
                  New Password
                </label>
                <input
                  id="rp-pass"
                  type="password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="rp-confirm"
                  className="block text-sm font-semibold text-[#00182D] mb-1.5"
                >
                  Confirm New Password
                </label>
                <input
                  id="rp-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Repeat new password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
                />
              </div>
              {error && (
                <p className="text-xs font-medium text-red-600" role="alert">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-[#00182D] hover:bg-[#032542] disabled:opacity-60 text-white text-sm font-semibold"
              >
                {submitting ? 'Updating Password...' : 'Save New Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
