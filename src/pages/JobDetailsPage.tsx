import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Flag,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CompanyLogo } from '../components/BrandMark';
import { ApplyModal } from '../components/ApplyModal';
import { JobCard } from '../components/JobCard';
import { AdSlot } from '../components/AdSlot';
import { JobListing } from '../types/database';

interface JobDetailsPageProps {
  jobId: string;
}

export const JobDetailsPage: React.FC<JobDetailsPageProps> = ({ jobId }) => {
  const {
    jobs,
    companies,
    navigate,
    savedJobIds,
    toggleSaveJob,
    applications,
    seekerProfile,
    reportJob,
  } = useApp();

  const [applyTarget, setApplyTarget] = useState<JobListing | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate salary or job terms');
  const [reportDetails, setReportDetails] = useState('');

  const job = jobs.find((j) => j.id === jobId);
  const company = companies.find((c) => c.id === job?.companyId);

  const relatedJobs = useMemo(() => {
    if (!job) return [];
    return jobs
      .filter((j) => j.id !== job.id && j.approvalStatus === 'approved' && j.category === job.category)
      .slice(0, 2);
  }, [job, jobs]);

  if (!job) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-10">
          <h1 className="font-display text-2xl font-bold text-[#102A43]">Vacancy Not Found</h1>
          <p className="text-sm text-slate-600 mt-2">
            This job listing may have expired or been removed by the employer.
          </p>
          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className="mt-6 px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-semibold"
          >
            Browse Open Vacancies
          </button>
        </div>
      </div>
    );
  }

  const isSaved = savedJobIds.includes(job.id);
  const existingApplication = applications.find(
    (a) => a.jobId === job.id && a.seekerId === seekerProfile.id
  );

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await reportJob(
      job.id,
      reportReason,
      reportDetails || 'Submitted from job details page.'
    );
    if (ok) {
      setReportOpen(false);
      setReportDetails('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('/jobs')}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#102A43] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Browse Jobs
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Job Details */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
              <div className="flex items-start gap-4">
                <CompanyLogo
                  logoKey={company?.logoKey || 'generic'}
                  logoUrl={company?.logoUrl}
                  name={company?.name || 'Employer'}
                  brandColor={company?.brandColor}
                  size="lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => company && navigate(`/companies/${company.id}`)}
                      className="font-semibold text-[#102A43] hover:text-[#08A66A] transition-colors"
                    >
                      {company?.name}
                    </button>
                    {company?.verificationStatus === 'verified' && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#08A66A]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified Employer
                      </span>
                    )}
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102A43] mt-1">
                    {job.title}
                  </h1>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      {job.location}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{job.employmentType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.experienceLevel}</span>
                  </div>
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <p className="text-xs text-slate-500">Monthly Compensation</p>
                <p className="font-mono text-lg font-bold text-[#102A43] tabular-nums mt-0.5">
                  {job.salaryDisplay}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  Apply by <strong className="text-[#102A43] font-mono tabular-nums">{job.deadline}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-slate-400" />
                  <strong className="text-[#102A43] font-mono tabular-nums">{job.applicantsCount}</strong> applicants
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleSaveJob(job.id)}
                  className={`px-4 py-2.5 rounded-lg border text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                    isSaved
                      ? 'border-[#08A66A] bg-[#EAF8F2] text-[#08A66A]'
                      : 'border-slate-200 text-[#102A43] hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                  {isSaved ? 'Saved' : 'Save Job'}
                </button>

                {existingApplication ? (
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/seeker')}
                    className="px-5 py-2.5 rounded-lg bg-[#EAF8F2] text-[#08A66A] text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Application Submitted
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setApplyTarget(job)}
                    className="px-6 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors"
                  >
                    Apply Now
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Role Description Sections */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-8">
            <section>
              <h2 className="font-display text-lg font-bold text-[#102A43] mb-3">
                Role Overview
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{job.summary}</p>
            </section>

            <section className="pt-6 border-t border-slate-100">
              <h2 className="font-display text-lg font-bold text-[#102A43] mb-3">
                Key Responsibilities
              </h2>
              <ul className="space-y-2.5 text-sm sm:text-base text-slate-700">
                {job.responsibilities.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-[#08A66A] font-bold mt-0.5">•</span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="pt-6 border-t border-slate-100">
              <h2 className="font-display text-lg font-bold text-[#102A43] mb-3">
                Requirements & Qualifications
              </h2>
              <ul className="space-y-2.5 text-sm sm:text-base text-slate-700">
                {job.requirements.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-[#08A66A] font-bold mt-0.5">•</span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="pt-6 border-t border-slate-100">
              <h2 className="font-display text-lg font-bold text-[#102A43] mb-3">
                Benefits & Perks
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-700">
                {job.benefits.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-[#F4F7FA] rounded-lg p-3">
                    <CheckCircle2 className="w-4 h-4 text-[#08A66A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        {/* Right Sidebar: Company Overview & Report */}
        <aside className="lg:col-span-4 space-y-6">
          {company && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <CompanyLogo
                  logoKey={company.logoKey}
                  logoUrl={company.logoUrl}
                  name={company.name}
                  brandColor={company.brandColor}
                  size="md"
                />
                <div>
                  <h2 className="font-display text-base font-bold text-[#102A43]">{company.name}</h2>
                  <p className="text-xs text-slate-500">
                    {company.industry} · {company.location}
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{company.summary}</p>
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                <p>
                  <strong className="text-[#102A43]">Team Size:</strong> {company.size}
                </p>
                <p>
                  <strong className="text-[#102A43]">Founded:</strong> {company.foundedYear}
                </p>
                <p>
                  <strong className="text-[#102A43]">URSB Reg:</strong>{' '}
                  <span className="font-mono">{company.ursbNumber}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/companies/${company.id}`)}
                className="w-full py-2.5 rounded-lg border border-slate-300 hover:border-[#102A43] text-sm font-semibold text-[#102A43] transition-colors"
              >
                View Company Profile
              </button>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <button
              type="button"
              onClick={() => setReportOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              Report suspicious or inaccurate listing
            </button>

            {reportOpen && (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-3 pt-4 border-t border-slate-100">
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#102A43]"
                >
                  <option value="Inaccurate salary or job terms">Inaccurate salary or job terms</option>
                  <option value="Suspected fraudulent recruitment">Suspected fraudulent recruitment</option>
                  <option value="Expired or duplicate vacancy">Expired or duplicate vacancy</option>
                </select>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide brief details for our moderation team..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#102A43]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-3 py-1.5 text-xs text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-[#102A43] text-white text-xs font-semibold"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>

          <AdSlot placement="sidebar" />
        </aside>
      </div>

      {/* Related Jobs */}
      {relatedJobs.length > 0 && (
        <section className="mt-12 pt-10 border-t border-slate-200">
          <h2 className="font-display text-xl font-bold text-[#102A43] mb-5">
            Similar Opportunities in {job.category}
          </h2>
          <div className="space-y-4">
            {relatedJobs.map((rel) => (
              <JobCard
                key={rel.id}
                job={rel}
                company={companies.find((c) => c.id === rel.companyId)}
                onApplyClick={(target) => setApplyTarget(target)}
              />
            ))}
          </div>
        </section>
      )}

      <ApplyModal
        job={applyTarget}
        company={companies.find((c) => c.id === applyTarget?.companyId)}
        onClose={() => setApplyTarget(null)}
      />
    </div>
  );
};
