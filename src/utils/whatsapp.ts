import { Company, JobListing } from '../types/database';
import { BRAND } from '../config/brand';

export function buildJobShareUrl(jobId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : BRAND.defaultPreviewUrl;
  return `${origin}/jobs/${encodeURIComponent(jobId)}`;
}

export function buildWhatsAppJobShareLink(job: JobListing, company?: Company): string {
  const url = buildJobShareUrl(job.id);
  const employer = company?.name ? ` at ${company.name}` : '';
  const salary = job.salaryDisplay ? `\nPay: ${job.salaryDisplay}` : '';
  const location = job.location ? `\nLocation: ${job.location}` : '';
  const deadline = job.deadline ? `\nDeadline: ${job.deadline}` : '';

  const text = `Hiring now: *${job.title}*${employer}${location}${salary}${deadline}\n\nView & apply on ${BRAND.name}:\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function normalizeUgandaWhatsAppNumber(phone?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 9) return null;
  if (digits.startsWith('256') && digits.length >= 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `256${digits.slice(1)}`;
  if (digits.length === 9 && digits.startsWith('7')) return `256${digits}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

export function buildWhatsAppDirectApplyLink(job: JobListing, company?: Company): string | null {
  const normalized = normalizeUgandaWhatsAppNumber(company?.phone);
  if (!normalized) return null;
  const url = buildJobShareUrl(job.id);
  const text = `Hello ${company?.name || 'Hiring Team'}, I am interested in the *${job.title}* role posted on ${BRAND.name} (${url}). Could you please share the next steps to apply?`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}
