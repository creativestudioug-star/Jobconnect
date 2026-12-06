import React from 'react';
import { Bookmark, Briefcase, CheckCircle2, Clock, Eye, MapPin, ShieldCheck } from 'lucide-react';
import { Company, JobListing } from '../types/database';
import { useApp } from '../context/AppContext';
import { CompanyLogo } from './BrandMark';

interface JobCardProps {
  job: JobListing;
  company?: Company;
  onApplyClick: (job: JobListing) => void;
  variant?: 'grid' | 'row';
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  company,
  onApplyClick,
  variant = 'grid',
}) => {
  const { navigate, savedJobIds, toggleSaveJob, applications, seekerProfile } = useApp();
  const isSaved = savedJobIds.includes(job.id);
  const hasApplied = applications.some(
    (app) => app.jobId === job.id && app.seekerId === seekerProfile.id
  );
  const isSampleListing = Boolean(
    (job.isSample || company?.isSample) && company?.verificationStatus !== 'verified'
  );

  if (variant === 'row') {
    return (
      <article className="bg-white rounded-xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-150 p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div
            className="flex items-start gap-4 cursor-pointer flex-1 min-w-0"
            onClick={() => navigate(`/jobs/${job.id}`)}
          >
            <CompanyLogo
              logoKey={company?.logoKey || 'generic'}
              logoUrl={company?.logoUrl}
              name={company?.name || 'Employer'}
              brandColor={company?.brandColor}
              size="md"
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                <span className="font-semibold text-[#00182D] truncate">
                  {company?.name || 'Verified Employer'}
                </span>
                {company?.verificationStatus === 'verified' ? (
                  <span
                    className="inline-flex items-center gap-1 text-[#047857] font-semibold shrink-0"
                    title="Verified Ugandan Employer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified</span>
                  </span>
                ) : isSampleListing ? (
                  <span
                    className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-medium shrink-0"
                    title="Sample listing awaiting employer verification"
                  >
                    Sample Listing
                  </span>
                ) : null}
                <span aria-hidden="true">·</span>
                <span className="shrink-0">{job.postedAt}</span>
              </div>

              <h3 className="type-card-title text-[#00182D] hover:text-[#047857] transition-colors">
                {job.title}
              </h3>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {job.location}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {job.employmentType}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  Due {job.deadline}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums shrink-0">
                  <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>
                    {job.viewsCount.toLocaleString()} {job.viewsCount === 1 ? 'view' : 'views'}
                  </span>
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                {job.summary}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-md bg-[#EAF0F4] text-[#032542] text-xs font-medium">
                  {job.category}
                  {job.subcategoryName ? ` · ${job.subcategoryName}` : ''}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#F3F6F8] text-slate-700 text-xs font-medium">
                  {job.experienceLevel}
                </span>
                {job.featured && (
                  <span className="px-2.5 py-1 rounded-md bg-[#00182D] text-[#00E879] text-xs font-semibold">
                    Featured
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
            <div className="sm:text-right">
              <p className="text-[11px] font-medium text-slate-500">Monthly Salary</p>
              <p className="text-sm font-semibold text-[#00182D] tabular-nums mt-0.5">
                {job.salaryDisplay}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSaveJob(job.id)}
                aria-label={isSaved ? 'Remove job from saved' : 'Save job'}
                aria-pressed={isSaved}
                className={`h-10 w-10 rounded-lg border flex items-center justify-center transition-colors ${
                  isSaved
                    ? 'border-[#047857] bg-[#E8FBF2] text-[#047857]'
                    : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-[#00182D]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              </button>

              {hasApplied ? (
                <button
                  type="button"
                  onClick={() => navigate(`/jobs/${job.id}`)}
                  className="h-10 px-4 rounded-lg bg-[#E8FBF2] text-[#047857] text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Applied
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onApplyClick(job)}
                  className="h-10 px-4 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn transition-colors whitespace-nowrap shrink-0"
                >
                  Apply Now
                </button>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-white rounded-xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-150 p-5 flex flex-col justify-between h-full">
      <div>
        {/* Card Header: Logo + Company + Verification + Bookmark */}
        <div className="flex items-start justify-between gap-3">
          <div
            className="flex items-center gap-3 min-w-0 cursor-pointer flex-1"
            onClick={() => navigate(`/jobs/${job.id}`)}
          >
            <CompanyLogo
              logoKey={company?.logoKey || 'generic'}
              logoUrl={company?.logoUrl}
              name={company?.name || 'Employer'}
              brandColor={company?.brandColor}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-semibold text-[#00182D] truncate">
                  {company?.name || 'Verified Employer'}
                </span>
                {company?.verificationStatus === 'verified' ? (
                  <span
                    className="inline-flex items-center gap-0.5 text-[#047857] font-semibold shrink-0"
                    title="Verified Ugandan Employer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Verified</span>
                  </span>
                ) : isSampleListing ? (
                  <span
                    className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium shrink-0"
                    title="Sample listing awaiting employer verification"
                  >
                    Sample
                  </span>
                ) : null}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                Posted {job.postedAt} · Due {job.deadline}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleSaveJob(job.id)}
            aria-label={isSaved ? 'Remove job from saved' : 'Save job'}
            aria-pressed={isSaved}
            className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
              isSaved
                ? 'border-[#047857] bg-[#E8FBF2] text-[#047857]'
                : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-[#00182D]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Title & Key Metadata */}
        <div
          className="mt-3.5 cursor-pointer"
          onClick={() => navigate(`/jobs/${job.id}`)}
        >
          <h3 className="type-card-title text-[#00182D] hover:text-[#047857] transition-colors line-clamp-2">
            {job.title}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{job.location}</span>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {job.employmentType}
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
            <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span>
              {job.viewsCount.toLocaleString()} {job.viewsCount === 1 ? 'view' : 'views'}
            </span>
          </div>

          <p className="mt-2.5 text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {job.summary}
          </p>
        </div>

        {/* Relevant Job Tags */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-md bg-[#EAF0F4] text-[#032542] text-xs font-medium">
            {job.category}
            {job.subcategoryName ? ` · ${job.subcategoryName}` : ''}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#F3F6F8] text-slate-700 text-xs font-medium">
            {job.experienceLevel}
          </span>
          {job.featured && (
            <span className="px-2.5 py-1 rounded-md bg-[#00182D] text-[#00E879] text-xs font-semibold">
              Featured
            </span>
          )}
        </div>
      </div>

      {/* Footer: Salary + Emerald Apply Now CTA */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-500">Salary</p>
          <p className="text-sm font-semibold text-[#00182D] tabular-nums truncate">
            {job.salaryDisplay}
          </p>
        </div>

        {hasApplied ? (
          <button
            type="button"
            onClick={() => navigate(`/jobs/${job.id}`)}
            className="h-10 px-4 rounded-lg bg-[#E8FBF2] text-[#047857] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            Applied
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onApplyClick(job)}
            className="h-10 px-4 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Apply Now
          </button>
        )}
      </div>
    </article>
  );
};
