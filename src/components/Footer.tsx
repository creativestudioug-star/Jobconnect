import React from 'react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandMark';

export const Footer: React.FC = () => {
  const { navigate } = useApp();

  return (
    <footer className="bg-[#00182D] text-slate-300 border-t border-[#032542]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand Summary */}
          <div className="lg:col-span-2 space-y-3.5">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 text-left"
            >
              <BrandMark className="w-8 h-8" />
              <span className="font-display text-xl font-bold text-white tracking-tight">
                JobConnect
              </span>
            </button>
            <p className="text-sm font-semibold text-[#00E879] tracking-wide">
              Find. Apply. Grow.
            </p>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Uganda’s trusted recruitment network connecting verified employers in Kampala,
              Entebbe, Jinja, Mbarara, and Gulu with qualified local professionals.
            </p>
            <p className="text-xs text-slate-400">
              Plot 14 Nakasero Road, Kampala, Uganda · support@jobconnect.ug
            </p>
          </div>

          {/* Job Seekers */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-3.5">For Job Seekers</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/jobs')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  Browse Jobs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/companies')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  Explore Companies
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/career-advice')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  Career Advice
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/register/seeker')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  Create Seeker Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/seeker')}
                  className="hover:text-[#00E879] transition-colors text-slate-200"
                >
                  Seeker Dashboard
                </button>
              </li>
            </ul>
          </div>

          {/* Employers */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-3.5">For Employers</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/register/employer')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  Employer Registration
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/employer')}
                  className="hover:text-[#00E879] transition-colors text-slate-200"
                >
                  Employer Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/post-job')}
                  className="hover:text-[#00E879] transition-colors text-slate-200"
                >
                  Post a Vacancy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/login?role=employer')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  Sign In
                </button>
              </li>
            </ul>
          </div>

          {/* Company & Documentation */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-3.5">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/documentation')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  Platform Documentation
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="hover:text-[#00E879] transition-colors"
                >
                  Password Recovery
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#032542] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} JobConnect Uganda Ltd. All rights reserved.</p>
          <p>Serving Kampala · Entebbe · Jinja · Mbarara · Gulu · Mbale</p>
        </div>
      </div>
    </footer>
  );
};
