import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  Eye,
  Flag,
  MapPin,
  MessageCircle,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CompanyLogo } from '../components/BrandMark';
import { ApplyModal } from '../components/ApplyModal';
import { JobCard } from '../components/JobCard';
import { JobListing } from '../types/database';
import {
  buildWhatsAppDirectApplyLink,
  buildWhatsAppJobShareLink,
} from '../utils/whatsapp';

interface JobDetailsPageProps {
  jobId: string;
}

export const JobDetailsPage: React.FC<JobDetailsPageProps> = ({ jobId }) => {
  const {
    jobs,
    companies,
    resolveSectorForJob,
    navigate,
    savedJobIds,
    toggleSaveJob,
    applications,
    currentUser,
    reportJob,
    recordJobView,
    authLoading,
  } = useApp();

  const [applyTarget, setApplyTarget] = useState<JobListing | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate salary or job terms');
  const [reportDetails, setReportDetails] = useState('');

  const job = jobs.find((j) => j.id === jobId);
  const company = companies.find((c) => c.id === job?.companyId);

  const triggeredViewJobRef = useRef<string | null>(null);
  useEffect(() => {
    if (authLoading || !job || job.approvalStatus !== 'approved') return;
    if (triggeredViewJobRef.current === job.id) return;
    triggeredViewJobRef.current = job.id;
    void recordJobView(job.id);
  }, [authLoading, job, recordJobView]);

  const relatedJobs = useMemo(() => {
    if (!job) return [];
    const targetSectorId = resolveSectorForJob(job)?.id;
    const sameSub = jobs.filter(
      (j) =>
        j.id !== job.id &&
        j.approvalStatus === 'approved' &&
        ((job.subcategoryId && j.subcategoryId === job.subcategoryId) ||
          (job.subcategoryName && j.subcategoryName === job.subcategoryName))
    );
    const sameSubIds = new Set(sameSub.map((j) => j.id));
    const sameCat = jobs.filter((j) => {
      if (j.id === job.id || j.approvalStatus !== 'approved' || sameSubIds.has(j.id)) return false;
      const secId = resolveSectorForJob(j)?.id;
      return (targetSectorId && secId === targetSectorId) || j.category === job.category;
    });
    const combined = [...sameSub, ...sameCat];
    if (combined.length >= 2) return combined.slice(0, 4);
    const combinedIds = new Set(combined.map((j) => j.id));
    const others = jobs.filter(
      (j) => j.id !== job.id && j.approvalStatus === 'approved' && !combinedIds.has(j.id)
    );
    return [...combined, ...others].slice(0, 4);
  }, [job, jobs, resolveSectorForJob]);

  if (!job) {
    return (
      <div className="bg-[#F3F6F8] py-14 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-9 text-center">
          <h1 className="type-page-title text-[#00182D]">Vacancy Not Found</h1>
          <p className="type-support text-slate-600 mt-2">
            This job listing may have expired or been removed by the employer.
          </p>
          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn"
          >
            Browse Open Vacancies
          </button>
        </div>
      </div>
    );
  }

  const isSaved = savedJobIds.includes(job.id);
  const existingApplication = applications.find(
    (a) => a.jobId === job.id && Boolean(currentUser?.id) && a.seekerId === currentUser?.id
  );
  const whatsAppShareUrl = buildWhatsAppJobShareLink(job, company);
  const whatsAppQuickApplyUrl = buildWhatsAppDirectApplyLink(job, company);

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
    <div>
      {/* Compact Navy Breadcrumb Bar */}
      <div className="bg-[#032542] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#00E879] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Browse Jobs
          </button>
          <div className="text-xs text-slate-300 flex flex-wrap items-center gap-2">
            <span>{job.category}</span>
            {job.subcategoryName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{job.subcategoryName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{job.location}</span>
          </div>
        </div>
      </div>

      {/* Main Detail Section */}
      <section className="bg-[#F3F6F8] py-7 sm:py-9">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main Job Details */}
            <div className="lg:col-span-8 min-w-0 space-y-5">
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 sm:p-7">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 sm:gap-5">
                  <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                    <CompanyLogo
                      logoKey={company?.logoKey || 'generic'}
                      logoUrl={company?.logoUrl}
                      name={company?.name || 'Employer'}
                      brandColor={company?.brandColor}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <button
                          type="button"
                          onClick={() => company && navigate(`/companies/${company.id}`)}
                          className="font-semibold text-[#00182D] hover:text-[#047857] transition-colors text-left"
                        >
                          {company?.name || 'Verified Employer'}
                        </button>
                        {company?.verificationStatus === 'verified' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Verified Employer
                          </span>
                        ) : job.isSample || company?.isSample ? (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-medium">
                            Sample Listing · Pending Employer Verification
                          </span>
                        ) : null}
                      </div>
                      <h1 className="type-page-title text-[#00182D] mt-1 break-words">
                        {job.title}
                      </h1>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-4 h-4 text-slate-400" />
                          {job.location}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{job.employmentType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{job.category}</span>
                        {job.subcategoryName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{job.subcategoryName}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{job.experienceLevel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className="text-xs font-medium text-slate-500">Monthly Compensation</p>
                    <p className="text-lg font-bold text-[#00182D] tabular-nums mt-0.5">
                      {job.salaryDisplay}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-5 border-t border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      Apply by{' '}
                      <strong className="text-[#00182D] font-mono tabular-nums">
                        {job.deadline}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-slate-400" />
                      <strong className="text-[#00182D] font-mono tabular-nums">
                        {job.applicantsCount}
                      </strong>{' '}
                      applicants
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-slate-400" />
                      <strong className="text-[#00182D] font-mono tabular-nums">
                        {job.viewsCount.toLocaleString()}
                      </strong>{' '}
                      {job.viewsCount === 1 ? 'view' : 'views'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full xl:w-auto shrink-0">
                    <a
                      href={whatsAppShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="justify-center px-3.5 py-2.5 rounded-lg border border-slate-200 text-[#00182D] hover:bg-[#E8FBF2] hover:border-[#047857]/40 hover:text-[#047857] text-sm font-semibold inline-flex items-center gap-2 transition-colors min-h-[44px] whitespace-nowrap"
                    >
                      <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => toggleSaveJob(job.id)}
                      className={`justify-center px-4 py-2.5 rounded-lg border text-sm font-semibold inline-flex items-center gap-2 transition-colors min-h-[44px] whitespace-nowrap ${
                        isSaved
                          ? 'border-[#047857] bg-[#E8FBF2] text-[#047857]'
                          : 'border-slate-200 text-[#00182D] hover:bg-[#EAF0F4]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 shrink-0 ${isSaved ? 'fill-current' : ''}`} />
                      <span>{isSaved ? 'Saved' : 'Save Job'}</span>
                    </button>

                    {existingApplication ? (
                      <button
                        type="button"
                        onClick={() => navigate('/applications')}
                        className="col-span-2 sm:col-span-1 justify-center px-5 py-2.5 rounded-lg bg-[#E8FBF2] text-[#047857] text-sm font-semibold inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Application Submitted</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setApplyTarget(job)}
                        className="col-span-2 sm:col-span-1 justify-center px-6 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn transition-colors min-h-[44px] whitespace-nowrap"
                      >
                        Apply Now
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Role Description Sections */}
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 sm:p-7 space-y-6">
                <section>
                  <h2 className="type-card-title text-lg text-[#00182D] mb-2.5">
                    Role Overview
                  </h2>
                  <p className="type-body text-slate-700">
                    {job.summary}
                  </p>
                </section>

                <section className="pt-5 border-t border-slate-100">
                  <h2 className="type-card-title text-lg text-[#00182D] mb-2.5">
                    Key Responsibilities
                  </h2>
                  <ul className="space-y-2 type-body text-slate-700">
                    {job.responsibilities.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-[#047857] font-semibold mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="pt-5 border-t border-slate-100">
                  <h2 className="type-card-title text-lg text-[#00182D] mb-2.5">
                    Requirements & Qualifications
                  </h2>
                  <ul className="space-y-2 type-body text-slate-700">
                    {job.requirements.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-[#047857] font-semibold mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                {job.skills && job.skills.length > 0 && (
                  <section className="pt-5 border-t border-slate-100">
                    <h2 className="type-card-title text-lg text-[#00182D] mb-2.5">
                      Required Skills
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {job.skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-3 py-1.5 rounded-md bg-[#EAF0F4] text-[#032542] text-xs font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </section>
                )}

                <section className="pt-5 border-t border-slate-100">
                  <h2 className="type-card-title text-lg text-[#00182D] mb-3">
                    Benefits & Perks
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-700">
                    {job.benefits.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 bg-[#EAF0F4] rounded-lg p-3">
                        <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>

            {/* Right Sidebar */}
            <aside className="lg:col-span-4 min-w-0 space-y-5 lg:sticky lg:top-20">
              {/* Role Snapshot Card */}
              <div className="bg-[#00182D] text-white rounded-xl p-5 space-y-4">
                <div>
                  <p className="type-eyebrow text-[#00E879]">
                    Role Snapshot
                  </p>
                  <h2 className="type-card-title text-white mt-1 break-words">{job.title}</h2>
                </div>
                <dl className="space-y-2 text-xs text-slate-300 border-t border-white/10 pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="shrink-0">Posted</dt>
                    <dd className="font-medium text-white text-right break-words min-w-0">{job.postedAt}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="shrink-0">Deadline</dt>
                    <dd className="font-medium text-white tabular-nums text-right break-words min-w-0">
                      {job.deadline}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="shrink-0">Experience</dt>
                    <dd className="font-medium text-white text-right break-words min-w-0">{job.experienceLevel}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="shrink-0">Location</dt>
                    <dd className="font-medium text-white text-right break-words min-w-0">{job.location}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="shrink-0">Views</dt>
                    <dd className="font-medium text-white tabular-nums text-right min-w-0">
                      {job.viewsCount.toLocaleString()}
                    </dd>
                  </div>
                  {job.applicationMethod && (
                    <div className="pt-2 border-t border-white/10 space-y-1">
                      <dt className="text-slate-400">Application Method</dt>
                      <dd className="font-medium text-white break-words">{job.applicationMethod}</dd>
                    </div>
                  )}
                </dl>
                <div className="space-y-2.5">
                  {!existingApplication && (
                    <button
                      type="button"
                      onClick={() => setApplyTarget(job)}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn transition-colors min-h-[44px]"
                    >
                      Submit Application
                    </button>
                  )}
                  {whatsAppQuickApplyUrl && (
                    <a
                      href={whatsAppQuickApplyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-lg bg-[#032542] hover:bg-white/15 border border-white/15 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors min-h-[44px]"
                    >
                      <MessageCircle className="w-4 h-4 text-[#00E879]" aria-hidden="true" />
                      <span>Quick Apply via WhatsApp</span>
                    </a>
                  )}
                  <a
                    href={whatsAppShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-4 rounded-lg border border-white/15 hover:border-[#00E879]/60 text-slate-200 hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors min-h-[40px]"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#00E879]" aria-hidden="true" />
                    <span>Share Job on WhatsApp</span>
                  </a>
                </div>
              </div>

              {company && (
                <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <CompanyLogo
                      logoKey={company.logoKey}
                      logoUrl={company.logoUrl}
                      name={company.name}
                      brandColor={company.brandColor}
                      size="md"
                    />
                    <div className="min-w-0">
                      <h2 className="type-card-title text-[#00182D] truncate">
                        {company.name}
                      </h2>
                      <p className="text-xs text-slate-500 truncate">
                        {company.industry} · {company.location}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {company.summary}
                  </p>
                  <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                    <p>
                      <strong className="text-[#00182D]">Team Size:</strong> {company.size}
                    </p>
                    <p>
                      <strong className="text-[#00182D]">Founded:</strong> {company.foundedYear}
                    </p>
                    <p>
                      <strong className="text-[#00182D]">URSB Reg:</strong>{' '}
                      <span className="font-mono">{company.ursbNumber}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/companies/${company.id}`)}
                    className="w-full py-2.5 rounded-lg border border-slate-300 hover:border-[#00182D] text-sm font-semibold text-[#00182D] transition-colors"
                  >
                    View Company Profile
                  </button>
                </div>
              )}

              <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
                <button
                  type="button"
                  onClick={() => setReportOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-red-600 transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Report suspicious or inaccurate listing
                </button>

                {reportOpen && (
                  <form
                    onSubmit={handleReportSubmit}
                    className="mt-4 space-y-3 pt-4 border-t border-slate-100"
                  >
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#00182D]"
                    >
                      <option value="Inaccurate salary or job terms">
                        Inaccurate salary or job terms
                      </option>
                      <option value="Suspected fraudulent recruitment">
                        Suspected fraudulent recruitment
                      </option>
                      <option value="Expired or duplicate vacancy">
                        Expired or duplicate vacancy
                      </option>
                    </select>
                    <textarea
                      rows={3}
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder="Provide brief details for our moderation team..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#00182D]"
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
                        className="px-3.5 py-1.5 rounded-lg bg-[#00182D] text-white text-xs font-semibold"
                      >
                        Submit Report
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Related Jobs */}
      <section className="bg-[#EAF0F4] py-8 lg:py-10 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 className="type-section-title text-[#00182D]">
              Similar Opportunities in Uganda
            </h2>
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#00182D]"
            >
              <span>Browse all vacancies</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {relatedJobs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {relatedJobs.map((rel) => (
                <JobCard
                  key={rel.id}
                  job={rel}
                  company={companies.find((c) => c.id === rel.companyId)}
                  onApplyClick={(target) => setApplyTarget(target)}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-slate-600">
                Explore additional sectors or create a job alert to get notified when similar roles
                are published.
              </p>
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="px-5 py-2.5 rounded-lg bg-[#00182D] text-white text-sm font-semibold whitespace-nowrap shrink-0"
              >
                Explore All Jobs
              </button>
            </div>
          )}
        </div>
      </section>

      <ApplyModal
        job={applyTarget}
        company={companies.find((c) => c.id === applyTarget?.companyId)}
        onClose={() => setApplyTarget(null)}
      />
    </div>
  );
};
