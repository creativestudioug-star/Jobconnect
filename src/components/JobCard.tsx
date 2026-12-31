import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  Eye,
  Factory,
  GraduationCap,
  HardHat,
  Headphones,
  HeartHandshake,
  Home,
  Landmark,
  Laptop,
  Megaphone,
  Palette,
  Plane,
  Radio,
  Scale,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Stethoscope,
  Tag,
  TrendingUp,
  Truck,
  Users,
  Zap,
} from 'lucide-react';
import { Company, EmploymentType, JobListing } from '../types/database';
import { useApp } from '../context/AppContext';
import { buildWhatsAppJobShareLink } from '../utils/whatsapp';

interface JobCardProps {
  job: JobListing;
  company?: Company;
  onApplyClick?: (job: JobListing) => void;
  variant?: 'grid' | 'row';
}

function formatEmploymentTypeLabel(type: EmploymentType): string {
  if (type === 'Full-time') return 'Full-Time';
  if (type === 'Part-time') return 'Part-Time';
  return type;
}

function formatPostedOnDate(postedDate?: string, postedAt?: string): string {
  const raw = (postedDate || '').trim();
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const utcDate = new Date(Date.UTC(year, month, day));
    if (!Number.isNaN(utcDate.getTime())) {
      const formatted = new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: '2-digit',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(utcDate);
      return `Posted on ${formatted}`;
    }
  }

  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      const formatted = new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: '2-digit',
        year: 'numeric',
      }).format(parsed);
      return `Posted on ${formatted}`;
    }
  }

  const rel = (postedAt || '').trim();
  if (!rel) return 'Posted recently';
  if (rel.toLowerCase().startsWith('posted')) return rel;
  return `Posted ${rel}`;
}

function getCategoryIcon(categoryText: string) {
  const lower = (categoryText || '').toLowerCase();

  if (/\b(hospitality|hotel|tourism|catering|travel|restaurant|guest)\b/.test(lower)) {
    return Home;
  }
  if (/\b(health|medical|medicine|nursing|pharmacy|clinic|hospital|dental|lab)\b/.test(lower)) {
    return Stethoscope;
  }
  if (/\b(education|academia|teaching|school|training|university|tutor)\b/.test(lower)) {
    return GraduationCap;
  }
  if (/\b(tech|it|software|web|mobile|data|cyber|cloud|ai|developer|digital)\b/.test(lower)) {
    return Laptop;
  }
  if (/\b(agri|farm|crop|livestock|poultry|fisher|veterinary)\b/.test(lower)) {
    return Sprout;
  }
  if (/\b(aviation|aerospace|pilot|aircraft|airport|flight)\b/.test(lower)) {
    return Plane;
  }
  if (/\b(bank|finance|accounting|audit|tax|insurance|fintech|microfinance)\b/.test(lower)) {
    return Landmark;
  }
  if (/\b(logistics|transport|freight|supply|procurement|driver|fleet|delivery|warehouse)\b/.test(lower)) {
    return Truck;
  }
  if (/\b(construction|engineering|civil|architect|electrical|mechanical|survey)\b/.test(lower)) {
    return HardHat;
  }
  if (/\b(retail|fmcg|store|merchandising|wholesale|commerce|shop)\b/.test(lower)) {
    return ShoppingBag;
  }
  if (/\b(sales|marketing|brand|advertising|pr|public relations)\b/.test(lower)) {
    return TrendingUp;
  }
  if (/\b(human resource|hr|recruitment|talent|people)\b/.test(lower)) {
    return Users;
  }
  if (/\b(legal|law|compliance|regulatory|advocate)\b/.test(lower)) {
    return Scale;
  }
  if (/\b(media|creative|design|graphic|journalism|content|art)\b/.test(lower)) {
    return Palette;
  }
  if (/\b(ngo|nonprofit|community|humanitarian|charity|development)\b/.test(lower)) {
    return HeartHandshake;
  }
  if (/\b(manufactur|industrial|factory|production|plant)\b/.test(lower)) {
    return Factory;
  }
  if (/\b(energy|power|utility|utilities|solar|oil|gas)\b/.test(lower)) {
    return Zap;
  }
  if (/\b(telecom|network|communications|broadcast)\b/.test(lower)) {
    return Radio;
  }
  if (/\b(real estate|property|facilities|housing)\b/.test(lower)) {
    return Building2;
  }
  if (/\b(security|safety|defense|guard)\b/.test(lower)) {
    return ShieldCheck;
  }
  if (/\b(customer service|support|call center|reception)\b/.test(lower)) {
    return Headphones;
  }

  return Briefcase;
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  company,
  onApplyClick,
  variant = 'grid',
}) => {
  const { navigate, savedJobIds, toggleSaveJob, resolveSectorForJob } = useApp();
  const [savingToggle, setSavingToggle] = useState(false);

  const isSaved = savedJobIds.includes(job.id);

  const categoryLabel = useMemo(() => {
    const resolved = resolveSectorForJob(job);
    return resolved?.name || job.category || 'General';
  }, [job, resolveSectorForJob]);

  const employmentLabel = useMemo(
    () => formatEmploymentTypeLabel(job.employmentType),
    [job.employmentType]
  );

  const postedLabel = useMemo(
    () => formatPostedOnDate(job.postedDate, job.postedAt),
    [job.postedAt, job.postedDate]
  );

  const CategoryIcon = useMemo(
    () => getCategoryIcon(`${categoryLabel} ${job.subcategoryName || ''} ${job.title}`),
    [categoryLabel, job.subcategoryName, job.title]
  );

  const whatsAppShareUrl = useMemo(
    () => buildWhatsAppJobShareLink(job, company),
    [job, company]
  );

  const handleOpenJob = () => {
    navigate(`/jobs/${job.id}`);
  };

  const handleToggleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (savingToggle) return;
    setSavingToggle(true);
    try {
      await toggleSaveJob(job.id);
    } finally {
      setSavingToggle(false);
    }
  };

  if (variant === 'row') {
    return (
      <article className="bg-white rounded-[24px] border border-slate-200/75 shadow-[0_8px_28px_-6px_rgba(0,24,45,0.08)] hover:shadow-[0_14px_34px_-8px_rgba(0,24,45,0.13)] hover:border-slate-300/80 transition-all duration-200 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4 min-w-0 flex-1">
          <button
            type="button"
            onClick={handleOpenJob}
            aria-label={`View details for ${job.title}`}
            className="w-12 h-12 rounded-xl bg-[#047857] hover:bg-[#03664A] text-white flex items-center justify-center shrink-0 shadow-[0_4px_10px_rgba(4,120,87,0.2)] transition-colors"
          >
            <CategoryIcon className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <h3
              onClick={handleOpenJob}
              className="text-[16px] sm:text-[17px] font-bold text-[#00182D] leading-[1.35] tracking-[-0.015em] hover:text-[#047857] transition-colors cursor-pointer break-words"
            >
              {job.title}
            </h3>

            <div className="mt-1 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#047857]">
              <Megaphone className="w-4 h-4 shrink-0 stroke-[2.2]" aria-hidden="true" />
              <span>We are hiring</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] font-medium text-slate-500">
              <span className="inline-flex items-center gap-2 min-w-0">
                <Tag className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span className="break-words">{categoryLabel}</span>
              </span>
              <span className="inline-flex items-center gap-2 shrink-0">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>{employmentLabel}</span>
              </span>
              <span className="inline-flex items-center gap-2 shrink-0 tabular-nums">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>{postedLabel}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2 shrink-0 pt-2 md:pt-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleSave}
              aria-label={isSaved ? 'Remove job from saved' : 'Save job'}
              aria-pressed={isSaved}
              title={isSaved ? 'Saved' : 'Save job'}
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                isSaved
                  ? 'bg-[#E8FBF2] text-[#047857]'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-[#00182D]'
              }`}
            >
              <Bookmark
                className={`w-[18px] h-[18px] ${isSaved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>

            <a
              href={whatsAppShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={`Share ${job.title} on WhatsApp`}
              title="Share on WhatsApp"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-slate-400 hover:bg-[#E8FBF2] hover:text-[#047857] transition-colors shrink-0"
            >
              <Share2 className="w-[18px] h-[18px]" aria-hidden="true" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => (onApplyClick ? onApplyClick(job) : handleOpenJob())}
            className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[#00182D] hover:bg-[#032542] text-white text-[13px] sm:text-[13.5px] font-semibold inline-flex items-center gap-1.5 sm:gap-2 shadow-[0_4px_12px_rgba(0,24,45,0.16)] transition-colors whitespace-nowrap shrink-0 min-h-[40px] sm:min-h-[42px]"
          >
            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{onApplyClick ? 'Quick Apply' : 'View Details'}</span>
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-white rounded-[24px] border border-slate-200/75 shadow-[0_8px_28px_-6px_rgba(0,24,45,0.08)] hover:shadow-[0_14px_34px_-8px_rgba(0,24,45,0.13)] hover:border-slate-300/80 transition-all duration-200 p-5 sm:p-6 flex flex-col justify-between h-full">
      <div>
        {/* 1. Card Header: Square Category Icon + Bold Title + Emerald Megaphone */}
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={handleOpenJob}
            aria-label={`View details for ${job.title}`}
            className="w-12 h-12 rounded-xl bg-[#047857] hover:bg-[#03664A] text-white flex items-center justify-center shrink-0 shadow-[0_4px_10px_rgba(4,120,87,0.2)] transition-colors"
          >
            <CategoryIcon className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <h3
              onClick={handleOpenJob}
              className="text-[16px] sm:text-[17px] font-bold text-[#00182D] leading-[1.35] tracking-[-0.015em] hover:text-[#047857] transition-colors cursor-pointer break-words"
            >
              {job.title}
            </h3>

            <div className="mt-1.5 flex items-center gap-1.5 text-[13.5px] font-semibold text-[#047857]">
              <Megaphone className="w-4 h-4 shrink-0 stroke-[2.2]" aria-hidden="true" />
              <span>We are hiring</span>
            </div>
          </div>
        </div>

        {/* 2. Three Job Information Rows */}
        <div className="mt-4 space-y-2.5">
          <div className="flex items-start gap-2.5 text-[13.5px] font-medium text-slate-500 leading-snug">
            <Tag className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="break-words min-w-0">{categoryLabel}</span>
          </div>

          <div className="flex items-start gap-2.5 text-[13.5px] font-medium text-slate-500 leading-snug">
            <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{employmentLabel}</span>
          </div>

          <div className="flex items-start gap-2.5 text-[13.5px] font-medium text-slate-500 leading-snug tabular-nums">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{postedLabel}</span>
          </div>
        </div>
      </div>

      {/* 3. Card Footer: Save + WhatsApp Share + Bottom-Right Action */}
      <div className="mt-5 pt-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleToggleSave}
            aria-label={isSaved ? 'Remove job from saved' : 'Save job'}
            aria-pressed={isSaved}
            title={isSaved ? 'Saved' : 'Save job'}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
              isSaved
                ? 'bg-[#E8FBF2] text-[#047857]'
                : 'text-slate-400 hover:bg-slate-100 hover:text-[#00182D]'
            }`}
          >
            <Bookmark
              className={`w-[18px] h-[18px] ${isSaved ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>

          <a
            href={whatsAppShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            aria-label={`Share ${job.title} on WhatsApp`}
            title="Share on WhatsApp"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-slate-400 hover:bg-[#E8FBF2] hover:text-[#047857] transition-colors shrink-0"
          >
            <Share2 className="w-[18px] h-[18px]" aria-hidden="true" />
          </a>
        </div>

        <button
          type="button"
          onClick={handleOpenJob}
          className="ml-auto px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[#00182D] hover:bg-[#032542] text-white text-[13px] sm:text-[13.5px] font-semibold inline-flex items-center gap-1.5 sm:gap-2 shadow-[0_4px_12px_rgba(0,24,45,0.16)] transition-colors whitespace-nowrap shrink-0 min-h-[40px] sm:min-h-[42px]"
        >
          <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>View Details</span>
        </button>
      </div>
    </article>
  );
};
