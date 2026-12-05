import React, { useMemo } from 'react';
import { Award, CheckCircle2, Globe2, MapPin, ShieldCheck, Users } from 'lucide-react';
import { HERO_IMAGE_URL, UGANDA_LOCATIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import { ResilientImage } from '../components/ResilientImage';

export const AboutUsPage: React.FC = () => {
  const { jobs, companies, navigate, setSearchIntent } = useApp();

  const approvedCount = useMemo(
    () => jobs.filter((j) => j.approvalStatus === 'approved').length,
    [jobs]
  );

  const regionalHubs = useMemo(
    () => UGANDA_LOCATIONS.filter((l) => l !== 'All Locations'),
    []
  );

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-[#00182D] text-white py-10 lg:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-bold text-[#00E879] uppercase tracking-wider">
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
                className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold transition-colors"
              >
                Explore Open Jobs
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="px-5 py-2.5 rounded-lg bg-[#032542] hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors"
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

      {/* Emerald Stats Strip */}
      <section className="bg-[#032542] text-white border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <p className="font-mono text-2xl font-bold text-[#00E879] tabular-nums">
              {approvedCount}
            </p>
            <p className="text-xs text-slate-300 mt-0.5">Active verified vacancies</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#00E879] tabular-nums">
              {companies.length}
            </p>
            <p className="text-xs text-slate-300 mt-0.5">Registered employers</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#00E879] tabular-nums">
              {regionalHubs.length}
            </p>
            <p className="text-xs text-slate-300 mt-0.5">Ugandan hiring hubs</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#00E879] tabular-nums">100%</p>
            <p className="text-xs text-slate-300 mt-0.5">URSB employer verification flow</p>
          </div>
        </div>
      </section>

      {/* Core Principles */}
      <section className="bg-[#F3F6F8] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-7">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#00182D]">
              Built for Transparency and Real Hiring Outcomes
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Every workflow on JobConnect is designed around verified trust, local Ugandan salary
              clarity, and fast employer-candidate matching.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3">
              <ShieldCheck className="w-7 h-7 text-[#047857]" />
              <h3 className="font-display text-base font-bold text-[#00182D]">
                01. Employer Verification
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every hiring company is checked against URSB registration details before receiving
                verified status on public listings.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3">
              <Users className="w-7 h-7 text-[#047857]" />
              <h3 className="font-display text-base font-bold text-[#00182D]">
                02. Structured Applications
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Candidates upload CVs once and track live application stages from submission through
                shortlist and interview.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3">
              <Globe2 className="w-7 h-7 text-[#047857]" />
              <h3 className="font-display text-base font-bold text-[#00182D]">
                03. Nationwide Reach
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Dedicated regional hubs covering Kampala, Entebbe, Jinja, Mbarara, Gulu, Mbale,
                Lira, and remote roles across Uganda.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3">
              <Award className="w-7 h-7 text-[#047857]" />
              <h3 className="font-display text-base font-bold text-[#00182D]">
                04. Fair Compensation
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Clear UGX salary bands on listings help job seekers and recruiters align expectations
                upfront.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Regional Hubs & Final CTA */}
      <section className="bg-[#EAF0F4] py-9 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#00182D]">
              Active Recruitment Hubs Across Uganda
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {regionalHubs.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    setSearchIntent({ location: city });
                    navigate('/jobs');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200/90 hover:border-[#00182D] text-xs font-semibold text-[#00182D] transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#047857]" />
                  <span>{city}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-7 sm:p-9 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <h2 className="font-display text-2xl font-bold text-[#00182D]">
                Ready to Hire or Find Your Next Role?
              </h2>
              <ul className="space-y-2 text-sm text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#047857]" />
                  Free candidate profiles, CV storage, and custom job alerts
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#047857]" />
                  Streamlined applicant shortlisting and CV downloads for HR teams
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/register/seeker')}
                className="px-5 py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold"
              >
                Join as Job Seeker
              </button>
              <button
                type="button"
                onClick={() => navigate('/register/employer')}
                className="px-5 py-3 rounded-lg bg-[#00182D] hover:bg-[#032542] text-white text-sm font-semibold"
              >
                Register as Employer
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
