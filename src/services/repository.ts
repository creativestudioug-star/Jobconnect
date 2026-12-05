import { SeekerProfile } from '../types/database';

export function formatUgx(amount: number): string {
  return `UGX ${amount.toLocaleString('en-UG')}`;
}

export function formatSalaryRange(minUgx: number, maxUgx: number): string {
  const fmt = (n: number) =>
    n >= 1000000 ? `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.round(n / 1000)}K`;
  return `UGX ${fmt(minUgx)} – ${fmt(maxUgx)} / mo`;
}

export function calculateProfileCompletion(profile: SeekerProfile): {
  percent: number;
  missingItems: string[];
} {
  const checks: Array<{ label: string; done: boolean }> = [
    { label: 'Full name & contact phone', done: Boolean(profile.fullName && profile.phone) },
    { label: 'Professional headline', done: Boolean(profile.headline.trim().length > 8) },
    { label: 'Career summary bio', done: Boolean(profile.bio.trim().length > 20) },
    { label: 'At least 3 skills added', done: profile.skills.length >= 3 },
    { label: 'Uploaded CV document', done: Boolean(profile.cvFileName) },
    { label: 'Work experience entry', done: profile.experience.length > 0 },
    { label: 'Education background', done: profile.education.length > 0 },
  ];

  const completed = checks.filter((c) => c.done).length;
  const percent = Math.round((completed / checks.length) * 100);
  const missingItems = checks.filter((c) => !c.done).map((c) => c.label);

  return { percent, missingItems };
}
