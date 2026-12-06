import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  GraduationCap,
  Home,
  MapPin,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { Company, EmploymentType, JobListing } from '../types/database';
import { useApp } from '../context/AppContext';
import { CompanyLogo } from './BrandMark';

interface JobCardProps {
  job: JobListing;
  company?: Company;
  onApplyClick: (job: JobListing) => void;
  variant?: 'grid' | 'row';
}

function formatEmploymentTypeLabel(type: EmploymentType): string {
  if (type === 'Full-time') return 'Full-Time';
  if (type === 'Part-time') return 'Part-Time';
  return type;
}

function formatCompactViews(count: number): string {
  const safe = Math.max(0, Number.isFinite(count) ? count : 0);
  if (safe === 1) return '1 view';
  if (safe < 1000) return `${safe} views`;
  const k = (safe / 1000).toFixed(1).replace(/\.0$/, '');
  return `${k}K views`;
}

function formatPostedBadge(postedAt: string): string {
  const clean = (postedAt || '').trim();
  if (!clean) return 'Recently posted';
  if (clean.toLowerCase() === 'today') return 'Posted today';
  if (clean.toLowerCase().startsWith('posted')) return clean;
  return `Posted ${clean}`;
}

function formatLocationLabel(location: string): string {
  const clean = (location || '').trim();
  if (!clean) return 'Uganda';
  if (clean.toLowerCase() === 'remote' || clean.toLowerCase().includes('uganda')) {
    return clean;
  }
  return `${clean}, Uganda`;
}

function parseSalaryParts(salaryDisplay?: string): { primary: string; period?: string } | null {
  const raw = (salaryDisplay || '').trim();
  if (!raw) return null;
  const match = raw.match(/^(.*?)\s*\/\s*(mo|month|yr|year|wk|week|day|hr|hour)\b\.?$/i);
  if (!match) return { primary: raw };
  const unitMap: Record<string, string> = {
    mo: 'Monthly',
    month: 'Monthly',
    yr: 'Yearly',
    year: 'Yearly',
    wk: 'Weekly',
    week: 'Weekly',
    day: 'Daily',
    hr: 'Hourly',
    hour: 'Hourly',
  };
  return {
    primary: match[1].trim(),
    period: unitMap[match[2].toLowerCase()],
  };
}

function extractEducationQualification(
  requirements: string[]
): { primary: string; sub: string } | null {
  if (!Array.isArray(requirements) || requirements.length === 0) return null;
  const joined = requirements.join(' • ');

  if (/\b(phd|doctorate)\b/i.test(joined)) {
    return { primary: 'Doctorate', sub: 'PhD' };
  }
  if (/\bmaster[’']?s\b/i.test(joined)) {
    return { primary: 'Master’s', sub: 'Degree' };
  }
  if (
    /\b(diploma\s+or\s+bachelor|bachelor[’']?s\s+(degree\s+)?or\s+diploma)\b/i.test(joined)
  ) {
    return { primary: 'Diploma / Degree', sub: 'Qualification' };
  }
  if (/\bbachelor[’']?s\b|\bbachelor\s+of\b/i.test(joined)) {
    return { primary: 'Bachelor’s', sub: 'Degree' };
  }
  if (
    /\b(certificate\s+or\s+(national\s+)?diploma|(national\s+)?diploma\s+or\s+(craft\s+)?certificate)\b/i.test(
      joined
    )
  ) {
    return { primary: 'Certificate / Diploma', sub: 'Qualification' };
  }
  if (/\bnational\s+diploma\b/i.test(joined)) {
    return { primary: 'National Diploma', sub: 'Qualification' };
  }
  if (/\bdiploma\b/i.test(joined)) {
    return { primary: 'Diploma', sub: 'Qualification' };
  }
  if (/\bcraft\s+certificate\b/i.test(joined)) {
    return { primary: 'Craft Certificate', sub: 'Qualification' };
  }
  if (/\bcertificate\b/i.test(joined)) {
    return { primary: 'Certificate', sub: 'Qualification' };
  }
  if (/\buace\b|\ba-?level\b/i.test(joined)) {
    return { primary: 'UACE', sub: 'A-Level' };
  }
  if (/\buce\b|\bo-?level\b/i.test(joined)) {
    return { primary: 'UCE', sub: 'O-Level' };
  }
  return null;
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  company,
  onApplyClick,
  variant = 'grid',
}) => {
  const { navigate, savedJobIds, toggleSaveJob, applications, seekerProfile, pushToast } = useApp();
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [skillsExpanded, setSkillsExpanded] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const isSaved = savedJobIds.includes(job.id);
  const hasApplied = applications.some(
    (app) => app.jobId === job.id && app.seekerId === seekerProfile.id
  );
  const isVerifiedEmployer = company?.verificationStatus === 'verified';
  const isSampleListing = Boolean((job.isSample || company?.isSample) && !isVerifiedEmployer);

  const remoteLabel = useMemo(() => {
    if (job.employmentType === 'Remote') return 'Remote';
    const text = `${job.location} ${job.title} ${job.summary}`.toLowerCase();
    if (/\bhybrid\b/.test(text)) return 'Hybrid / Remote Option';
    if (/\bremote\b/.test(text)) return 'Remote Option';
    return null;
  }, [job.employmentType, job.location, job.summary, job.title]);

  const salaryParts = useMemo(
    () =>
      job.salaryMinUgx > 0 || job.salaryMaxUgx > 0 || job.salaryDisplay
        ? parseSalaryParts(job.salaryDisplay)
        : null,
    [job.salaryDisplay, job.salaryMaxUgx, job.salaryMinUgx]
  );

  const educationInfo = useMemo(
    () => extractEducationQualification(job.requirements),
    [job.requirements]
  );

  const detailItems = useMemo(() => {
    const items: Array<{
      key: string;
      icon: 'salary' | 'experience' | 'education' | 'posted';
      primary: string;
      secondary?: string;
      title?: string;
    }> = [];

    if (salaryParts) {
      items.push({
        key: 'salary',
        icon: 'salary',
        primary: salaryParts.primary,
        secondary: salaryParts.period,
      });
    }

    if (job.experienceLevel?.trim()) {
      items.push({
        key: 'experience',
        icon: 'experience',
        primary: job.experienceLevel.trim(),
        secondary: 'Experience',
      });
    }

    if (educationInfo) {
      items.push({
        key: 'education',
        icon: 'education',
        primary: educationInfo.primary,
        secondary: educationInfo.sub,
      });
    }

    items.push({
      key: 'posted',
      icon: 'posted',
      primary: formatPostedBadge(job.postedAt),
      secondary: job.deadline ? `Due ${job.deadline}` : undefined,
      title: job.postedDate ? `Published ${job.postedDate}` : undefined,
    });

    return items;
  }, [educationInfo, job.deadline, job.experienceLevel, job.postedAt, job.postedDate, salaryParts]);

  const displayedSkills = useMemo(() => {
    const clean = (job.skills || []).map((s) => s.trim()).filter(Boolean);
    if (skillsExpanded) return clean;
    return clean.slice(0, 3);
  }, [job.skills, skillsExpanded]);

  const remainingSkillsCount = Math.max(
    0,
    (job.skills || []).filter((s) => s.trim().length > 0).length - 3
  );

  const hasLongSummary = (job.summary || '').trim().length > 150;

  const handleOpenJob = () => {
    navigate(`/jobs/${job.id}`);
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const jobUrl = `${window.location.origin}/jobs/${job.id}`;
    const shareTitle = `${job.title} — ${company?.name || 'JobConnect256'}`;
    const shareText = `${job.title} (${formatEmploymentTypeLabel(job.employmentType)}) in ${job.location} on JobConnect256.`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: jobUrl });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(jobUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = jobUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedShare(true);
      pushToast('Job link copied', `Share URL copied for ${job.title}.`, 'success');
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      pushToast('Share link', jobUrl, 'info');
    }
  };

  const detailColsClass =
    detailItems.length >= 4
      ? 'grid-cols-2 @lg:grid-cols-4'
      : detailItems.length === 3
        ? 'grid-cols-2 @lg:grid-cols-3'
        : 'grid-cols-2';

  const renderDetailIcon = (icon: 'salary' | 'experience' | 'education' | 'posted') => {
    const iconClass = 'w-4 h-4 text-[#032542] shrink-0 mt-0.5';
    switch (icon) {
      case 'salary':
        return <Banknote className={iconClass} aria-hidden="true" />;
      case 'experience':
        return <Clock className={iconClass} aria-hidden="true" />;
      case 'education':
        return <GraduationCap className={iconClass} aria-hidden="true" />;
      case 'posted':
        return <Calendar className={iconClass} aria-hidden="true" />;
    }
  };

  return (
    <article
      className={`@container bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_14px_-4px_rgba(0,24,45,0.07)] hover:shadow-[0_10px_28px_-8px_rgba(0,24,45,0.12)] hover:border-slate-300/90 transition-all duration-150 p-5 sm:p-6 flex flex-col justify-between ${
        variant === 'grid' ? 'h-full' : ''
      }`}
    >
      <div>
        {/* 1. Employer Header + Job Identity */}
        <div className="flex items-start gap-3.5 sm:gap-5">
          {/* Employer Logo with Verified Badge */}
          <button
            type="button"
            onClick={handleOpenJob}
            aria-label={`View ${job.title} at ${company?.name || 'Employer'}`}
            className="relative shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E879]"
          >
            <CompanyLogo
              logoKey={company?.logoKey || 'generic'}
              logoUrl={company?.logoUrl}
              name={company?.name || 'Employer'}
              brandColor={company?.brandColor || '#00182D'}
              size="lg"
              className="w-14 h-14 sm:w-[74px] sm:h-[74px] rounded-xl text-base sm:text-lg"
            />
            {isVerifiedEmployer && (
              <span
                className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#047857] text-white border-2 border-white flex items-center justify-center shadow-xs"
                title="Verified Employer"
                aria-label="Verified Employer"
              >
                <Check className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
              </span>
            )}
          </button>

          {/* Header Content Right of Logo */}
          <div className="min-w-0 flex-1">
            {/* Top Utility Bar: Employment Type Badge + Views + Bookmark */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8FBF2] text-[#047857] text-xs font-semibold whitespace-nowrap shrink-0">
                  <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{formatEmploymentTypeLabel(job.employmentType)}</span>
                </span>
                {job.featured && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#00182D] text-[#00E879] text-[11px] font-semibold whitespace-nowrap shrink-0">
                    Featured
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                <span
                  className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#032542] tabular-nums whitespace-nowrap"
                  title={`${job.viewsCount.toLocaleString()} ${job.viewsCount === 1 ? 'view' : 'views'}`}
                >
                  <Eye className="w-4 h-4 text-[#032542]/75 shrink-0" aria-hidden="true" />
                  <span>{formatCompactViews(job.viewsCount)}</span>
                </span>

                <span aria-hidden="true" className="h-4 w-px bg-slate-200" />

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void toggleSaveJob(job.id);
                  }}
                  aria-label={isSaved ? 'Remove job from saved' : 'Save job'}
                  aria-pressed={isSaved}
                  title={isSaved ? 'Saved' : 'Save job'}
                  className={`h-9 w-9 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                    isSaved
                      ? 'bg-[#E8FBF2] text-[#047857]'
                      : 'text-[#00182D] hover:bg-[#F5F8FC]'
                  }`}
                >
                  <Bookmark
                    className={`w-[18px] h-[18px] ${isSaved ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {/* Job Title */}
            <h3
              onClick={handleOpenJob}
              className="mt-2 text-lg sm:text-[21px] font-bold text-[#00182D] tracking-[-0.02em] leading-snug hover:text-[#047857] transition-colors cursor-pointer break-words"
            >
              {job.title}
            </h3>

            {/* Employer Name */}
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#032542]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (company) {
                    navigate(`/companies/${company.id}`);
                  } else {
                    handleOpenJob();
                  }
                }}
                className="inline-flex items-center gap-1.5 font-medium text-[#032542] hover:text-[#047857] transition-colors text-left min-w-0"
              >
                <Building2 className="w-4 h-4 text-[#032542]/75 shrink-0" aria-hidden="true" />
                <span className="truncate">{company?.name || 'Employer on JobConnect256'}</span>
              </button>
              {isSampleListing && (
                <span
                  className="px-2 py-0.5 rounded bg-[#F5F8FC] text-slate-600 text-[11px] font-medium shrink-0"
                  title="Sample listing awaiting employer verification"
                >
                  Sample
                </span>
              )}
            </div>

            {/* Location & Remote Availability */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-[13px] text-[#032542]/85">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-[#032542]/75 shrink-0" aria-hidden="true" />
                <span className="truncate">{formatLocationLabel(job.location)}</span>
              </span>
              {remoteLabel && (
                <>
                  <span aria-hidden="true" className="h-3.5 w-px bg-slate-200" />
                  <span className="inline-flex items-center gap-1.5 shrink-0 font-medium text-[#00182D]">
                    <Home className="w-3.5 h-3.5 text-[#032542]/80 shrink-0" aria-hidden="true" />
                    <span>{remoteLabel}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 2. Employment Details Strip (#F5F8FC) */}
        <div className="mt-4 bg-[#F5F8FC] rounded-xl px-3.5 py-3 sm:px-4 sm:py-3.5">
          <div className={`grid ${detailColsClass} gap-x-3 gap-y-3 @lg:gap-0 @lg:divide-x @lg:divide-slate-200/80`}>
            {detailItems.map((item, idx) => (
              <div
                key={item.key}
                title={item.title}
                className={`flex items-start gap-2.5 min-w-0 ${
                  idx > 0 ? '@lg:pl-3.5' : ''
                } ${idx < detailItems.length - 1 ? '@lg:pr-3' : ''}`}
              >
                {renderDetailIcon(item.icon)}
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#00182D] tabular-nums leading-snug break-words">
                    {item.primary}
                  </p>
                  {item.secondary && (
                    <p className="text-[11px] sm:text-xs text-slate-500 leading-tight mt-0.5 truncate">
                      {item.secondary}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Job Description Preview (~3 lines + subtle Read More) */}
        {job.summary?.trim() && (
          <div className="mt-4">
            <p
              onClick={handleOpenJob}
              className={`text-sm text-[#032542]/85 leading-relaxed cursor-pointer ${
                summaryExpanded ? '' : 'line-clamp-3'
              }`}
            >
              {job.summary}
            </p>
            {hasLongSummary && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSummaryExpanded((prev) => !prev);
                }}
                className="mt-1 text-xs font-semibold text-[#047857] hover:text-[#00182D] transition-colors"
              >
                {summaryExpanded ? 'Show less' : 'Read more'}
              </button>
            )}
          </div>
        )}

        {/* 4. Skills & Requirements Tags (Max 3 + "+N more") */}
        {displayedSkills.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            {displayedSkills.map((skill) => (
              <span
                key={skill}
                className="px-3 py-1 rounded-full bg-[#E8FBF2] text-[#047857] text-xs font-medium whitespace-nowrap"
              >
                {skill}
              </span>
            ))}
            {remainingSkillsCount > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSkillsExpanded((prev) => !prev);
                }}
                className="px-3 py-1 rounded-full bg-[#E8FBF2] hover:bg-[#D1FAE5] text-[#047857] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                {skillsExpanded ? 'Show fewer' : `+${remainingSkillsCount} more`}
              </button>
            )}
          </div>
        )}
      </div>

      {/* 5. Card Footer: Verification Indicator + Share + Apply Now */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          {isVerifiedEmployer ? (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[#047857]">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Verified Employer</span>
            </span>
          ) : isSampleListing ? (
            <span className="text-xs font-medium text-slate-500">
              Sample Listing · Pending Verification
            </span>
          ) : (
            <button
              type="button"
              onClick={handleOpenJob}
              className="text-xs font-semibold text-[#032542] hover:text-[#047857] transition-colors"
            >
              View full details →
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 ml-auto shrink-0">
          <button
            type="button"
            onClick={handleShare}
            aria-label={`Share ${job.title}`}
            title={copiedShare ? 'Link copied' : 'Share job link'}
            className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
              copiedShare
                ? 'border-[#047857] bg-[#E8FBF2] text-[#047857]'
                : 'border-slate-200 bg-white text-[#00182D] hover:bg-[#F5F8FC] hover:border-slate-300'
            }`}
          >
            {copiedShare ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Share2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {hasApplied ? (
            <button
              type="button"
              onClick={handleOpenJob}
              className="h-10 sm:h-11 px-4 sm:px-5 rounded-xl bg-[#E8FBF2] text-[#047857] text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Applied</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onApplyClick(job);
              }}
              className="h-10 sm:h-11 px-4 sm:px-5 rounded-xl bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Apply Now</span>
              <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
