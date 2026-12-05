import React from 'react';
import { Award, CheckCircle2, Globe2, ShieldCheck, Users } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/constants';
import { useApp } from '../context/AppContext';
import { ResilientImage } from '../components/ResilientImage';

export const AboutUsPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-[#102A43] text-white py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-semibold text-[#08A66A] uppercase tracking-wider">
              About JobConnect · Find. Apply. Grow.
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Connecting Uganda’s Skilled Workforce with Trusted Employers
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Founded in Kampala, JobConnect replaces fragmented job boards and unverified postings
              with a structured recruitment platform where every employer is vetted and every
              applicant can track their progress transparently.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="px-5 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors"
              >
                Explore Open Jobs
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors"
              >
                Contact Our Team
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-white/10 shadow-xl">
              <ResilientImage
                src={HERO_IMAGE_URL}
                alt="JobConnect Kampala team collaborating"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Core Principles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102A43]">
            Built for Transparency and Real Hiring Outcomes
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Every workflow on JobConnect is designed around verified trust, local Ugandan salary
            clarity, and fast employer-candidate matching.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            <ShieldCheck className="w-7 h-7 text-[#08A66A]" />
            <h3 className="font-display text-base font-bold text-[#102A43]">
              01. Employer Verification
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every hiring company is checked against URSB registration details before receiving
              verified status on public listings.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            <Users className="w-7 h-7 text-[#08A66A]" />
            <h3 className="font-display text-base font-bold text-[#102A43]">
              02. Structured Applications
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Candidates upload CVs once and track live application stages from submission through
              shortlist and interview.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            <Globe2 className="w-7 h-7 text-[#08A66A]" />
            <h3 className="font-display text-base font-bold text-[#102A43]">
              03. Nationwide Reach
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Dedicated regional hubs covering Kampala, Entebbe, Jinja, Mbarara, Gulu, Mbale, Lira,
              and remote roles across Uganda.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            <Award className="w-7 h-7 text-[#08A66A]" />
            <h3 className="font-display text-base font-bold text-[#102A43]">
              04. Fair Compensation
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Clear UGX salary bands on listings help job seekers and recruiters align expectations
              upfront.
            </p>
          </div>
        </div>
      </section>

      {/* Regional Impact Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <h2 className="font-display text-2xl font-bold text-[#102A43]">
              Ready to Hire or Find Your Next Role?
            </h2>
            <ul className="space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#08A66A]" />
                Free candidate profiles, CV storage, and custom job alerts
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#08A66A]" />
                Streamlined applicant shortlisting and CV downloads for HR teams
              </li>
            </ul>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/register/seeker')}
              className="px-5 py-3 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold"
            >
              Join as Job Seeker
            </button>
            <button
              type="button"
              onClick={() => navigate('/register/employer')}
              className="px-5 py-3 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-sm font-semibold"
            >
              Register as Employer
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
