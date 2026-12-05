import React, { useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  MailCheck,
  Shield,
  User,
} from 'lucide-react';
import { JOB_CATEGORIES, UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { BrandMark } from '../components/BrandMark';

export const LoginPage: React.FC = () => {
  const { login, resendVerification, supabaseConfigured, navigate } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          <div className="flex items-center gap-2.5 mb-6">
            <BrandMark className="w-8 h-8" />
            <span className="font-display text-lg font-bold text-[#00182D]">JobConnect</span>
          </div>

          <h1 className="font-display text-2xl font-bold text-[#00182D]">
            Sign in to Your Account
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Access your candidate applications, employer vacancies, or administration tools.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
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
                onClick={() => navigate('/register/seeker')}
                className="text-[#047857] hover:underline"
              >
                Job Seeker Sign Up
              </button>
              <button
                type="button"
                onClick={() => navigate('/register/employer')}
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

            <div className="p-4 rounded-xl bg-[#032542] border border-white/10 flex items-start gap-3">
              <Shield className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Administrator Console</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Protected governance for employer verification, job approvals, and ad campaigns.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SeekerRegisterPage: React.FC = () => {
  const { registerSeeker, resendVerification, navigate } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+256 ');
  const [location, setLocation] = useState('Kampala');
  const [preferredCategory, setPreferredCategory] = useState<string>(JOB_CATEGORIES[0]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (fullName.trim().length < 3) next.fullName = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (phone.trim().length < 9) next.phone = 'Enter a valid Ugandan phone number (+256...).';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (password !== confirmPassword) next.confirmPassword = 'Passwords do not match.';
    if (!acceptedTerms) next.terms = 'Please accept the platform terms to continue.';

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setErrors({});
    setServerError('');
    setSubmitting(true);
    try {
      const res = await registerSeeker({
        fullName,
        email,
        phone,
        location,
        preferredCategory,
        password,
      });
      if (!res.ok) {
        setServerError(res.error || 'Unable to register account.');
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
          <h1 className="font-display text-2xl font-bold text-[#00182D]">Verify Your Email</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            We sent a confirmation link to <strong>{email}</strong>. Click the link in your inbox
            to activate your Job Seeker profile and sign in.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => navigate('/login')}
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
        <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
          Candidate Registration
        </p>
        <h1 className="font-display text-2xl font-bold text-[#00182D] mt-1">
          Create Your Job Seeker Account
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Build your profile, upload your CV, and apply to verified Ugandan employers.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="s-name" className="block text-sm font-semibold text-[#00182D] mb-1">
              Full Name
            </label>
            <input
              id="s-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Catherine Namono"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
            />
            {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="s-email" className="block text-sm font-semibold text-[#00182D] mb-1">
                Email Address
              </label>
              <input
                id="s-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="s-phone" className="block text-sm font-semibold text-[#00182D] mb-1">
                Phone Number
              </label>
              <input
                id="s-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+256 772 000 000"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="s-loc" className="block text-sm font-semibold text-[#00182D] mb-1">
                Current City
              </label>
              <select
                id="s-loc"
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
              <label htmlFor="s-cat" className="block text-sm font-semibold text-[#00182D] mb-1">
                Primary Field
              </label>
              <select
                id="s-cat"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="s-pass" className="block text-sm font-semibold text-[#00182D] mb-1">
                Password
              </label>
              <input
                id="s-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
            </div>

            <div>
              <label htmlFor="s-confirm" className="block text-sm font-semibold text-[#00182D] mb-1">
                Confirm Password
              </label>
              <input
                id="s-confirm"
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
              I agree to JobConnect’s candidate terms and consent to verified employers viewing my
              submitted applications.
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
            className="w-full py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] disabled:opacity-60 text-[#00182D] text-sm font-bold transition-colors"
          >
            {submitting ? 'Creating Account...' : 'Create Job Seeker Account'}
          </button>
        </form>

        <p className="text-xs text-center text-slate-600 mt-6">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-semibold text-[#00182D] hover:underline"
          >
            Sign in here
          </button>{' '}
          · Hiring for a company?{' '}
          <button
            type="button"
            onClick={() => navigate('/register/employer')}
            className="font-semibold text-[#047857] hover:underline"
          >
            Employer Sign Up
          </button>
        </p>
      </div>
    </div>
  );
};

export const EmployerRegisterPage: React.FC = () => {
  const { registerEmployer, resendVerification, navigate } = useApp();
  const [companyName, setCompanyName] = useState('');
  const [ursbNumber, setUrsbNumber] = useState('');
  const [industry, setIndustry] = useState<string>(JOB_CATEGORIES[0]);
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+256 ');
  const [location, setLocation] = useState('Kampala');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (companyName.trim().length < 2) next.companyName = 'Company name is required.';
    if (contactName.trim().length < 2) next.contactName = 'HR / Contact person name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid work email.';
    if (phone.trim().length < 9) next.phone = 'Enter a valid phone number.';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setErrors({});
    setServerError('');
    setSubmitting(true);
    try {
      const res = await registerEmployer({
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
        setServerError(res.error || 'Unable to register employer account.');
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
          <h1 className="font-display text-2xl font-bold text-[#00182D]">Verify Your Work Email</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            We sent a confirmation link to <strong>{email}</strong>. Confirm your email to activate
            your Employer Dashboard for <strong>{companyName}</strong>.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => navigate('/login')}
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
        <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
          Employer Onboarding
        </p>
        <h1 className="font-display text-2xl font-bold text-[#00182D] mt-1">
          Register Your Organization
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Post vacancies, manage applicants, and earn your Verified Ugandan Employer badge.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="e-company" className="block text-sm font-semibold text-[#00182D] mb-1">
                Company Name
              </label>
              <input
                id="e-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Nile Agro Processors Ltd"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.companyName && <p className="text-xs text-red-600 mt-1">{errors.companyName}</p>}
            </div>

            <div>
              <label htmlFor="e-ursb" className="block text-sm font-semibold text-[#00182D] mb-1">
                URSB Registration No.
              </label>
              <input
                id="e-ursb"
                type="text"
                value={ursbNumber}
                onChange={(e) => setUrsbNumber(e.target.value)}
                placeholder="e.g. URSB-800200..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#047857] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="e-ind" className="block text-sm font-semibold text-[#00182D] mb-1">
                Primary Industry
              </label>
              <select
                id="e-ind"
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
              <label htmlFor="e-loc" className="block text-sm font-semibold text-[#00182D] mb-1">
                Headquarters City
              </label>
              <select
                id="e-loc"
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
          </div>

          <div>
            <label htmlFor="e-contact" className="block text-sm font-semibold text-[#00182D] mb-1">
              HR / Hiring Contact Name
            </label>
            <input
              id="e-contact"
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="e.g. Beatrice Kyomuhendo"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
            />
            {errors.contactName && <p className="text-xs text-red-600 mt-1">{errors.contactName}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="e-email" className="block text-sm font-semibold text-[#00182D] mb-1">
                Work Email
              </label>
              <input
                id="e-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hr@company.co.ug"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="e-phone" className="block text-sm font-semibold text-[#00182D] mb-1">
                Company Phone
              </label>
              <input
                id="e-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+256 312 000 000"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
              />
              {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="e-pass" className="block text-sm font-semibold text-[#00182D] mb-1">
              Password
            </label>
            <input
              id="e-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none"
            />
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
          </div>

          {serverError && (
            <p className="text-xs font-medium text-red-600" role="alert">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-[#00182D] hover:bg-[#032542] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {submitting ? 'Creating Employer Account...' : 'Register Employer Account'}
          </button>
        </form>

        <p className="text-xs text-center text-slate-600 mt-6">
          Looking for a job instead?{' '}
          <button
            type="button"
            onClick={() => navigate('/register/seeker')}
            className="font-semibold text-[#047857] hover:underline"
          >
            Job Seeker Registration
          </button>
        </p>
      </div>
    </div>
  );
};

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
  const { completePasswordReset, currentUser, navigate } = useApp();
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
    currentUser?.role === 'admin'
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
