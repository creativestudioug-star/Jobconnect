import React, { useState } from 'react';
import { ArrowRight, Building2, Check, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND } from '../config/brand';
import { BrandMark, BrandWordmark } from '../components/BrandMark';
import { ThemeToggle } from '../components/ThemeToggle';
import { PWAInstallButton } from '../components/PWAInstallButton';

type SelectedRole = 'job_seeker' | 'employer';

export const AuthLandingPage: React.FC = () => {
  const { navigate, setIntendedAuthRole, intendedAuthRole } = useApp();
  const [selectedRole, setSelectedRole] = useState<SelectedRole | null>(intendedAuthRole);

  const handleSelectRole = (role: SelectedRole) => {
    setSelectedRole(role);
    setIntendedAuthRole(role);
    navigate(`/login?role=${role}`);
  };

  const handleContinue = () => {
    if (!selectedRole) return;
    setIntendedAuthRole(selectedRole);
    navigate(`/login?role=${selectedRole}`);
  };

  const handleSignIn = () => {
    if (selectedRole) {
      setIntendedAuthRole(selectedRole);
      navigate(`/login?role=${selectedRole}`);
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9F8] text-[#00182D] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#00182D] focus:text-[#00E879] focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>
      {/* Minimal SaaS Header */}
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

          <nav className="flex items-center gap-1.5 sm:gap-4 shrink-0" aria-label="Primary links">
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="hidden sm:inline-flex items-center px-2.5 py-2 text-sm font-medium text-slate-600 hover:text-[#00182D] transition-colors min-h-[44px] whitespace-nowrap"
            >
              Find Jobs
            </button>
            <button
              type="button"
              onClick={() => navigate('/companies')}
              className="hidden sm:inline-flex items-center px-2.5 py-2 text-sm font-medium text-slate-600 hover:text-[#00182D] transition-colors min-h-[44px] whitespace-nowrap"
            >
              Companies
            </button>
            <PWAInstallButton variant="icon" />
            <ThemeToggle variant="icon" />
            <button
              type="button"
              onClick={handleSignIn}
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00182D] text-xs sm:text-sm font-semibold text-[#00182D] transition-colors min-h-[38px] sm:min-h-[44px] whitespace-nowrap shrink-0 inline-flex items-center justify-center"
            >
              Sign In
            </button>
          </nav>
        </div>
      </header>

      {/* Main Centered SaaS Role Selection */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12 focus:outline-none"
      >
        <div className="w-full max-w-4xl space-y-7 sm:space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <p className="type-eyebrow text-[#047857]">
              {BRAND.name} · Uganda
            </p>
            <h1
              className="font-display font-bold tracking-[-0.025em] text-[#00182D] mt-2 leading-[1.16]"
              style={{ fontSize: 'clamp(1.625rem, 2.7vw, 2.25rem)', textWrap: 'balance' }}
            >
              {BRAND.tagline}
            </h1>
            <p className="mt-2.5 type-body text-slate-600">
              {BRAND.identity}
            </p>
          </div>

          {/* Two Compact Selectable Panels */}
          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
            role="group"
            aria-label="Choose account type"
          >
            {/* Panel 1: Job Seeker */}
            <button
              type="button"
              aria-pressed={selectedRole === 'job_seeker'}
              onClick={() => handleSelectRole('job_seeker')}
              className={`group text-left bg-[#E8FBF2] rounded-xl p-4 sm:p-5 transition-all duration-150 border ${
                selectedRole === 'job_seeker'
                  ? 'border-[#047857] ring-2 ring-[#00E879] shadow-md'
                  : 'border-[#047857]/20 hover:border-[#047857]/50 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    selectedRole === 'job_seeker'
                      ? 'bg-[#047857] text-white'
                      : 'bg-white text-[#047857]'
                  }`}
                >
                  <UserCheck className="w-5 h-5" />
                </div>

                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                    selectedRole === 'job_seeker'
                      ? 'bg-[#00E879] border-[#00E879] text-[#00182D]'
                      : 'border-[#047857]/30 bg-white text-transparent'
                  }`}
                  aria-hidden="true"
                >
                  <Check className="w-3 h-3 stroke-[2.75]" />
                </span>
              </div>

              <p className="type-eyebrow text-[#047857] mt-3.5">
                Job Seeker
              </p>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#00182D] mt-1 tracking-[-0.01em]">
                Find verified work
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-700 truncate">
                Apply in one click to verified Ugandan employers.
              </p>
            </button>

            {/* Panel 2: Employer */}
            <button
              type="button"
              aria-pressed={selectedRole === 'employer'}
              onClick={() => handleSelectRole('employer')}
              className={`group text-left bg-[#00182D] text-white rounded-xl p-4 sm:p-5 transition-all duration-150 border ${
                selectedRole === 'employer'
                  ? 'border-[#00E879] ring-2 ring-[#00E879] shadow-md'
                  : 'border-[#032542] hover:border-[#00E879]/60 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    selectedRole === 'employer'
                      ? 'bg-[#00E879] text-[#00182D]'
                      : 'bg-[#032542] text-[#00E879]'
                  }`}
                >
                  <Building2 className="w-5 h-5" />
                </div>

                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                    selectedRole === 'employer'
                      ? 'bg-[#00E879] border-[#00E879] text-[#00182D]'
                      : 'border-white/25 bg-[#032542] text-transparent'
                  }`}
                  aria-hidden="true"
                >
                  <Check className="w-3 h-3 stroke-[2.75]" />
                </span>
              </div>

              <p className="type-eyebrow text-[#00E879] mt-3.5">
                Employer
              </p>
              <h2 className="font-display text-base sm:text-lg font-semibold text-white mt-1 tracking-[-0.01em]">
                Hire top Ugandan talent
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-200 truncate">
                Publish vacancies and shortlist candidates with ease.
              </p>
            </button>
          </div>

          {/* Action Footer */}
          <div className="max-w-md mx-auto space-y-3.5 text-center">
            <button
              type="button"
              disabled={!selectedRole}
              onClick={handleContinue}
              className={`w-full py-3.5 px-6 rounded-xl type-btn inline-flex items-center justify-center gap-2 transition-all min-h-[48px] ${
                selectedRole
                  ? 'bg-[#00182D] hover:bg-[#032542] text-white shadow-sm'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>
                {selectedRole === 'employer'
                  ? 'Continue as Employer'
                  : selectedRole === 'job_seeker'
                    ? 'Continue as Job Seeker'
                    : 'Select an account type to continue'}
              </span>
              {selectedRole && <ArrowRight className="w-4 h-4 text-[#00E879]" />}
            </button>

            <p className="text-xs sm:text-sm font-normal text-slate-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={handleSignIn}
                className="font-semibold text-[#00182D] hover:text-[#047857] underline underline-offset-2"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="py-5 px-4 sm:px-6 border-t border-slate-200/70 bg-white/60">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500 font-medium">
          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className="hover:text-[#00182D] transition-colors"
          >
            Browse Vacancies
          </button>
          <button
            type="button"
            onClick={() => navigate('/home')}
            className="hover:text-[#00182D] transition-colors"
          >
            Explore Platform
          </button>
        </div>
      </footer>
    </div>
  );
};
