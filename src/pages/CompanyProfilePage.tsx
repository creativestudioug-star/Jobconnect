import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Globe, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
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

  if (!company) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-10">
          <h1 className="font-display text-2xl font-bold text-[#102A43]">Company Not Found</h1>
          <button
            type="button"
            onClick={() => navigate('/companies')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-semibold"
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('/companies')}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#102A43] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Companies
      </button>

      {/* Company Header */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden mb-8">
        <div className="h-28 bg-gradient-to-r from-[#102A43] via-[#1B3B5A] to-[#08A66A]" />
        <div className="px-6 sm:px-8 pb-8 -mt-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="p-1.5 bg-white rounded-2xl shadow-md">
                <CompanyLogo
                  logoKey={company.logoKey}
                  logoUrl={company.logoUrl}
                  name={company.name}
                  brandColor={company.brandColor}
                  size="lg"
                />
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102A43]">
                    {company.name}
                  </h1>
                  {company.verificationStatus === 'verified' && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#08A66A]">
                      <ShieldCheck className="w-4 h-4" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-600 mt-0.5">
                  {company.industry} · {company.location}, Uganda · {company.size}
                </p>
              </div>
            </div>

            <div className="text-sm text-slate-600 font-mono tabular-nums">
              {openVacancies.length} open {openVacancies.length === 1 ? 'position' : 'positions'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Overview & Benefits */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#102A43]">About {company.name}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{company.summary}</p>
            <div className="pt-3 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Mission
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">{company.mission}</p>
            </div>
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>Headquarters: {company.location}, Uganda</span>
              </p>
              <p className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-400" />
                <span>{company.website}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{company.email}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{company.phone}</span>
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="font-display text-base font-bold text-[#102A43] mb-3">
              Employee Benefits
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {company.benefits.map((b, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#08A66A] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Open Vacancies */}
        <div className="lg:col-span-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#102A43]">
            Open Vacancies at {company.name}
          </h2>
          {openVacancies.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
              <p className="text-sm text-slate-600">
                {company.name} currently has no active openings listed. Check back soon or browse
                other Ugandan employers.
              </p>
            </div>
          ) : (
            openVacancies.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                company={company}
                onApplyClick={(target) => setApplyTarget(target)}
              />
            ))
          )}
        </div>
      </div>

      <ApplyModal
        job={applyTarget}
        company={company}
        onClose={() => setApplyTarget(null)}
      />
    </div>
  );
};
