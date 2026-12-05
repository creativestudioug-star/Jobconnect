import React from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from '../components/BrandMark';

export const AuthLandingPage: React.FC = () => {
  const { navigate, setIntendedAuthRole } = useApp();

  const handleSelectRole = (
    role: 'job_seeker' | 'employer',
    destination: 'register' | 'login'
  ) => {
    setIntendedAuthRole(role);
    if (destination === 'register') {
      navigate(role === 'employer' ? '/register/employer' : '/register/seeker');
    } else {
      navigate(`/login?role=${role}`);
    }
  };

  return (
    <div className="bg-[#F3F6F8]">
      {/* Dark Navy Gateway Hero */}
      <section className="bg-[#00182D] text-white py-10 sm:py-14 border-b border-[#032542]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2.5 mb-4">
            <BrandMark className="w-9 h-9" />
            <span className="font-display text-2xl font-extrabold tracking-tight text-white">
              JobConnect
            </span>
          </div>

          <p className="text-xs sm:text-sm font-bold text-[#00E879] uppercase tracking-wider">
            Find. Apply. Grow. · Uganda’s Verified Recruitment Platform
          </p>

          <h1
            className="font-display font-extrabold tracking-tight text-white mt-2.5 mx-auto max-w-2xl leading-[1.14]"
            style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.85rem)', textWrap: 'balance' }}
          >
            Sign in or create your account to access JobConnect
          </h1>

          <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            Select how you want to use JobConnect before signing in or creating your account.
          </p>
        </div>
      </section>

      {/* Two Clear Role Options */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Option 1: Job Seeker */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:border-[#00182D] transition-all p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#00182D] text-[#00E879] flex items-center justify-center">
                <UserCheck className="w-6 h-6" />
              </div>

              <h2 className="font-display text-2xl font-bold text-[#00182D] mt-5">
                Continue as Job Seeker
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Explore verified openings across Kampala and regional hubs, upload your CV once,
                save roles, and track every application.
              </p>

              <ul className="mt-5 space-y-2.5 text-sm text-[#00182D] font-medium">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                  <span>One-click applications to verified Ugandan employers</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                  <span>Private CV vault, profile builder, and custom job alerts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                  <span>Real-time application status and interview updates</span>
                </li>
              </ul>
            </div>

            <div className="mt-7 pt-5 border-t border-slate-100 space-y-2.5">
              <button
                type="button"
                onClick={() => handleSelectRole('job_seeker', 'register')}
                className="w-full py-3 px-5 rounded-xl bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Continue as Job Seeker</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectRole('job_seeker', 'login')}
                className="w-full py-2.5 px-5 rounded-xl border border-slate-300 hover:border-[#00182D] text-[#00182D] text-sm font-semibold transition-colors"
              >
                Already registered? Sign In as Job Seeker
              </button>
            </div>
          </div>

          {/* Option 2: Employer */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:border-[#00182D] transition-all p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#032542] text-[#00E879] flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>

              <h2 className="font-display text-2xl font-bold text-[#00182D] mt-5">
                Continue as Employer
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Register your organization, earn URSB employer verification, publish vacancies, and
                review candidate CVs in one hiring workspace.
              </p>

              <ul className="mt-5 space-y-2.5 text-sm text-[#00182D] font-medium">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                  <span>Verified employer company profile and logo showcase</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                  <span>Publish vacancies across Uganda with transparent UGX ranges</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                  <span>Shortlist applicants and securely download candidate CVs</span>
                </li>
              </ul>
            </div>

            <div className="mt-7 pt-5 border-t border-slate-100 space-y-2.5">
              <button
                type="button"
                onClick={() => handleSelectRole('employer', 'register')}
                className="w-full py-3 px-5 rounded-xl bg-[#00182D] hover:bg-[#032542] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Continue as Employer</span>
                <ArrowRight className="w-4 h-4 text-[#00E879]" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectRole('employer', 'login')}
                className="w-full py-2.5 px-5 rounded-xl border border-slate-300 hover:border-[#00182D] text-[#00182D] text-sm font-semibold transition-colors"
              >
                Already registered? Sign In as Employer
              </button>
            </div>
          </div>
        </div>

        {/* Quiet Public Browsing & Trust Strip */}
        <div className="mt-8 bg-[#EAF0F4] border border-slate-200/80 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#00182D]">
            <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0" />
            <span>
              Protected by Supabase Authentication and strict role-based access control.
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs sm:text-sm font-semibold shrink-0">
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="inline-flex items-center gap-1.5 text-[#047857] hover:text-[#00182D] transition-colors"
            >
              <Briefcase className="w-4 h-4" />
              <span>Browse Public Vacancies</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="text-[#00182D] hover:text-[#047857] transition-colors"
            >
              Explore Platform
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
