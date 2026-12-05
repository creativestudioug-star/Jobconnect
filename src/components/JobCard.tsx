import React from 'react';
import { Bookmark, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { Company, JobListing } from '../types/database';
import { useApp } from '../context/AppContext';
import { CompanyLogo } from './BrandMark';

interface JobCardProps {
  job: JobListing;
  company?: Company;
  onApplyClick: (job: JobListing) => void;
}

export const JobCard: React.FC<JobCardProps> = ({ job, company, onApplyClick }) => {
  const { navigate, savedJobIds, toggleSaveJob, applications, seekerProfile } = useApp();
  const isSaved = savedJobIds.includes(job.id);
  const hasApplied = applications.some(
    (app) => app.jobId === job.id && app.seekerId === seekerProfile.id
  );

  return (
    <article className="bg-white rounded-xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-150 p-5 sm:p-6">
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
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="font-medium text-[#102A43] truncate">
                {company?.name || 'Verified Employer'}
              </span>
              {company?.verificationStatus === 'verified' && (
                <span
                  className="inline-flex items-center gap-1 text-[#08A66A] font-medium shrink-0"
                  title="Verified Ugandan Employer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified</span>
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{job.postedAt}</span>
            </div>

            <h3 className="font-display text-lg font-bold text-[#102A43] hover:text-[#08A66A] transition-colors leading-snug">
              {job.title}
            </h3>

            {/* Unboxed clean metadata with typographic separators */}
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {job.location}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>{job.employmentType}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>{job.category}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>{job.experienceLevel}</span>
            </div>

            <p className="mt-2.5 text-sm text-slate-600 line-clamp-2 leading-relaxed">
              {job.summary}
            </p>
          </div>
        </div>

        {/* Right Column: Salary & Actions */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
          <div className="sm:text-right">
            <p className="text-xs text-slate-500">Compensation</p>
            <p className="font-mono text-sm font-semibold text-[#102A43] tabular-nums mt-0.5">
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
                  ? 'border-[#08A66A] bg-[#EAF8F2] text-[#08A66A]'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-[#102A43]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>

            {hasApplied ? (
              <button
                type="button"
                onClick={() => navigate(`/jobs/${job.id}`)}
                className="h-10 px-4 rounded-lg bg-[#EAF8F2] text-[#08A66A] text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                Applied
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onApplyClick(job)}
                className="h-10 px-4 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Apply Now
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
