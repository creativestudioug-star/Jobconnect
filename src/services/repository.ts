import { SeekerProfile } from '../types/database';

export function formatUgx(amount: number): string {
  return `UGX ${amount.toLocaleString('en-UG')}`;
}

export function formatSalaryRange(minUgx: number, maxUgx: number): string {
  const fmt = (n: number) =>
    n >= 1000000 ? `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.round(n / 1000)}K`;
  return `UGX ${fmt(minUgx)} – ${fmt(maxUgx)} / mo`;
}

export interface ProfileCompletionResult {
  percent: number;
  missingItems: string[];
  requiredSectionsComplete: boolean;
  sections: {
    info: boolean;
    education: boolean;
    experience: boolean;
    skills: boolean;
    cv: boolean;
  };
}

export function calculateProfileCompletion(profile: SeekerProfile): ProfileCompletionResult {
  const infoComplete = Boolean(
    profile.fullName.trim().length >= 2 &&
      profile.phone.trim().length >= 7 &&
      profile.location.trim().length >= 2 &&
      profile.headline.trim().length >= 3 &&
      profile.bio.trim().length >= 15
  );
  const educationComplete = profile.education.length > 0;
  const experienceComplete = profile.experience.length > 0;
  const skillsComplete = profile.skills.length > 0;
  const cvComplete = Boolean(profile.cvFileName);

  const checks: Array<{ label: string; done: boolean }> = [
    { label: 'Personal information, headline & bio', done: infoComplete },
    { label: 'Education background', done: educationComplete },
    { label: 'Work experience entry', done: experienceComplete },
    { label: 'Skills & expertise', done: skillsComplete },
    { label: 'Uploaded CV document', done: cvComplete },
  ];

  const completed = checks.filter((c) => c.done).length;
  const percent = Math.round((completed / checks.length) * 100);
  const missingItems = checks.filter((c) => !c.done).map((c) => c.label);
  const requiredSectionsComplete =
    infoComplete && educationComplete && experienceComplete && skillsComplete;

  return {
    percent,
    missingItems,
    requiredSectionsComplete,
    sections: {
      info: infoComplete,
      education: educationComplete,
      experience: experienceComplete,
      skills: skillsComplete,
      cv: cvComplete,
    },
  };
}
