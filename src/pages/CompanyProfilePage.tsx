import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CompanyLogo } from '../components/BrandMark';
import { JobCard } from '../components/JobCard';
import { ApplyModal } from '../components/ApplyModal';
import { JobListing } from '../types/database';

interface CompanyProfilePageProps {
  companyId: string;
}

export const CompanyProfilePage: React.FC<CompanyProfilePageProps> = ({ companyId }) => {
  const { companies, jobs, navigate } = useApp();
  const [applyTarget, setApplyTarget] = useState<JobListing | null>(null);

  const company = companies.find((c) => c.id === companyId);

  const otherCompanies = useMemo(
    () => companies.filter((c) => c.id !== companyId).slice(0, 3),
    [companies, companyId]
  );

  if (!company) {
    return (
      <div className="bg-[#F3F6F8] py-14 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-9 text-center">
          <h1 className="type-page-title text-[#00182D]">Company Not Found</h1>
          <button
            type="button"
            onClick={() => navigate('/companies')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#00182D] text-white type-btn"
          >
            Back to Companies
          </button>
        </div>
      </div>
    );
  }

  const openVacancies = jobs.filter(
    (j) => j.companyId === company.id && j.approvalStatus === 'approved'
  );

  return (
    <div>
      {/* Compact Navy Back Bar */}
      <div className="bg-[#032542] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/companies')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#00E879] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Companies
          </button>
          <span className="text-xs text-slate-300 font-mono tabular-nums">
            {openVacancies.length} open {openVacancies.length === 1 ? 'position' : 'positions'}
          </span>
        </div>
      </div>

      {/* Main Profile Content */}
      <section className="bg-[#F3F6F8] py-7 sm:py-9">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Company Header */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-[#00182D] via-[#032542] to-[#047857]" />
            <div className="px-4 sm:px-8 pb-6 -mt-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex items-end gap-3 sm:gap-4 min-w-0">
                  <div className="p-1.5 bg-white rounded-2xl shadow-md shrink-0">
                    <CompanyLogo
                      logoKey={company.logoKey}
                      logoUrl={company.logoUrl}
                      name={company.name}
                      brandColor={company.brandColor}
                      size="lg"
                    />
                  </div>
                  <div className="pb-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="type-page-title text-[#00182D] break-words">
                        {company.name}
                      </h1>
                      {company.verificationStatus === 'verified' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                          <ShieldCheck className="w-4 h-4" />
                          Verified
                        </span>
                      ) : company.isSample ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-medium">
                          Sample Organization · Unverified
                        </span>
                      ) : null}
                    </div>
                    <p className="type-support text-slate-600 mt-0.5">
                      {company.industry} · {company.location}, Uganda · {company.size}
                    </p>
                  </div>
                </div>

                <div className="text-sm font-semibold text-[#047857] tabular-nums">
                  {openVacancies.length} active {openVacancies.length === 1 ? 'role' : 'roles'}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Overview & Benefits */}
            <div className="lg:col-span-4 min-w-0 space-y-5">
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                <h2 className="type-card-title text-[#00182D]">
                  About {company.name}
                </h2>
                <p className="type-support text-slate-600">{company.summary}</p>
                <div className="pt-3 border-t border-slate-100">
                  <h3 className="type-label text-slate-500 uppercase tracking-wider mb-1.5">
                    Mission
                  </h3>
                  <p className="type-support text-slate-700">{company.mission}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  <p className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="break-words min-w-0">Headquarters: {company.location}, Uganda</span>
                  </p>
                  <p className="flex items-center gap-2 min-w-0">
                    <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="break-all min-w-0">{company.website}</span>
                  </p>
                  <p className="flex items-center gap-2 min-w-0">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="break-all min-w-0">{company.email}</span>
                  </p>
                  <p className="flex items-center gap-2 min-w-0">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="break-words min-w-0">{company.phone}</span>
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
                <h2 className="type-card-title text-[#00182D] mb-3">
                  Employee Benefits
                </h2>
                <ul className="space-y-2 type-support text-slate-700">
                  {company.benefits.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right: Open Vacancies */}
            <div className="lg:col-span-8 min-w-0 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="type-section-title text-[#00182D]">
                  Open Vacancies at {company.name}
                </h2>
              </div>

              {openVacancies.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200/90 p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="type-card-title text-[#00182D]">
                      No current open positions at {company.name}
                    </p>
                    <p className="type-support text-slate-600 mt-1">
                      Browse active vacancies across Uganda or create a job alert to get notified
                      when {company.name} posts a new opening.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/jobs')}
                    className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn whitespace-nowrap shrink-0"
                  >
                    Browse All Jobs
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {openVacancies.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      company={company}
                      onApplyClick={(target) => setApplyTarget(target)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* More Verified Employers Band */}
      {otherCompanies.length > 0 && (
        <section className="bg-[#EAF0F4] py-8 border-t border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="type-card-title text-lg text-[#00182D]">
                More Ugandan Employers
              </h2>
              <button
                type="button"
                onClick={() => navigate('/companies')}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#047857] hover:text-[#00182D]"
              >
                <span>View directory</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {otherCompanies.map((other) => (
                <article
                  key={other.id}
                  onClick={() => navigate(`/companies/${other.id}`)}
                  className="bg-white rounded-xl border border-slate-200/90 hover:border-[#00182D] p-4 flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <CompanyLogo
                    logoKey={other.logoKey}
                    logoUrl={other.logoUrl}
                    name={other.name}
                    brandColor={other.brandColor}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#00182D] truncate">
                      {other.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {other.industry} · {other.location}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <ApplyModal
        job={applyTarget}
        company={company}
        onClose={() => setApplyTarget(null)}
      />
    </div>
  );
};
