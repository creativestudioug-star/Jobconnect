import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from '../components/BrandMark';

type SelectedRole = 'job_seeker' | 'employer';

export const AuthLandingPage: React.FC = () => {
  const { navigate, setIntendedAuthRole, intendedAuthRole } = useApp();
  const [selectedRole, setSelectedRole] = useState<SelectedRole | null>(intendedAuthRole);

  const handleSelectRole = (role: SelectedRole) => {
    setSelectedRole(role);
    setIntendedAuthRole(role);
  };

  const handleContinue = () => {
    if (!selectedRole) return;
    setIntendedAuthRole(selectedRole);
    navigate(selectedRole === 'employer' ? '/register/employer' : '/register/seeker');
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
      {/* Minimal SaaS Header */}
      <header className="bg-white/90 backdrop-blur-xs border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left shrink-0 min-h-[44px]"
          >
            <BrandMark className="w-8 h-8" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[#00182D]">
              JobConnect
            </span>
          </button>

          <nav className="flex items-center gap-2 sm:gap-5" aria-label="Primary links">
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="px-2.5 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#00182D] transition-colors min-h-[44px]"
            >
              Find Jobs
            </button>
            <button
              type="button"
              onClick={() => navigate('/companies')}
              className="hidden sm:inline-flex items-center px-2.5 py-2 text-sm font-semibold text-slate-600 hover:text-[#00182D] transition-colors min-h-[44px]"
            >
              Companies
            </button>
            <button
              type="button"
              onClick={handleSignIn}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00182D] text-xs sm:text-sm font-semibold text-[#00182D] transition-colors min-h-[44px]"
            >
              Sign In
            </button>
          </nav>
        </div>
      </header>

      {/* Main Centered SaaS Role Selection */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-4xl space-y-7 sm:space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-widest text-[#047857]">
              JobConnect Uganda
            </p>
            <h1
              className="font-display font-extrabold tracking-tight text-[#00182D] mt-2 leading-[1.12]"
              style={{ fontSize: 'clamp(1.75rem, 3.6vw, 2.6rem)', textWrap: 'balance' }}
            >
              Your next opportunity starts here.
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              Connect with opportunities and talent across Uganda.
            </p>
          </div>

          {/* Two Compact Selectable Panels */}
          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
            role="radiogroup"
            aria-label="Choose account type"
          >
            {/* Panel 1: Job Seeker */}
            <button
              type="button"
              role="radio"
              aria-checked={selectedRole === 'job_seeker'}
              onClick={() => handleSelectRole('job_seeker')}
              className={`group text-left bg-white rounded-2xl p-6 sm:p-7 transition-all duration-150 border flex flex-col justify-between ${
                selectedRole === 'job_seeker'
                  ? 'border-[#00182D] ring-2 ring-[#00E879] shadow-md'
                  : 'border-slate-200/90 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                      selectedRole === 'job_seeker'
                        ? 'bg-[#00182D] text-[#00E879]'
                        : 'bg-[#F0F5F3] text-[#047857]'
                    }`}
                  >
                    <UserCheck className="w-5 h-5" />
                  </div>

                  <span
                    className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                      selectedRole === 'job_seeker'
                        ? 'bg-[#00E879] border-[#00E879] text-[#00182D]'
                        : 'border-slate-300 bg-white text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                  </span>
                </div>

                <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857] mt-5">
                  Job Seeker
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#00182D] mt-1">
                  Find verified work faster
                </h2>

                <ul className="mt-4 space-y-2.5 text-xs sm:text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>Apply in one click to verified Ugandan employers</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>Save jobs, manage your CV, and get tailored alerts</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>Track shortlisting and interviews in real time</span>
                  </li>
                </ul>
              </div>
            </button>

            {/* Panel 2: Employer */}
            <button
              type="button"
              role="radio"
              aria-checked={selectedRole === 'employer'}
              onClick={() => handleSelectRole('employer')}
              className={`group text-left bg-white rounded-2xl p-6 sm:p-7 transition-all duration-150 border flex flex-col justify-between ${
                selectedRole === 'employer'
                  ? 'border-[#00182D] ring-2 ring-[#00E879] shadow-md'
                  : 'border-slate-200/90 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                      selectedRole === 'employer'
                        ? 'bg-[#00182D] text-[#00E879]'
                        : 'bg-[#F0F4F8] text-[#00182D]'
                    }`}
                  >
                    <Building2 className="w-5 h-5" />
                  </div>

                  <span
                    className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                      selectedRole === 'employer'
                        ? 'bg-[#00E879] border-[#00E879] text-[#00182D]'
                        : 'border-slate-300 bg-white text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                  </span>
                </div>

                <p className="text-[11px] font-bold uppercase tracking-wider text-[#00182D] mt-5">
                  Employer
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#00182D] mt-1">
                  Hire top Ugandan talent
                </h2>

                <ul className="mt-4 space-y-2.5 text-xs sm:text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>Earn a URSB-verified employer badge and showcase</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>Publish vacancies with clear UGX salary bands</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>Shortlist applicants and download candidate CVs</span>
                  </li>
                </ul>
              </div>
            </button>
          </div>

          {/* Action Footer */}
          <div className="max-w-md mx-auto space-y-3.5 text-center">
            <button
              type="button"
              disabled={!selectedRole}
              onClick={handleContinue}
              className={`w-full py-3.5 px-6 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all min-h-[48px] ${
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

            <p className="text-xs sm:text-sm text-slate-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={handleSignIn}
                className="font-bold text-[#00182D] hover:text-[#047857] underline underline-offset-2"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      </main>

      {/* Quiet Security Footer */}
      <footer className="py-5 px-4 sm:px-6 border-t border-slate-200/70 bg-white/60">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0" />
            <span>Protected by Supabase Authentication &amp; role-based access control</span>
          </div>
          <div className="flex items-center gap-4 font-medium">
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
        </div>
      </footer>
    </div>
  );
};
