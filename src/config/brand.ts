export const BRAND = {
  name: 'JobConnect256',
  prefix: 'JobConnect',
  accentSuffix: '256',
  tagline: 'Connecting Talent With Opportunity.',
  shortDescriptor: "Uganda's Recruitment Network",
  identity:
    'JobConnect256 is a professional employment and recruitment marketplace originating in Uganda, designed to connect job seekers, employers, recruitment agencies and organizations.',
  metaTitle: 'JobConnect256 — Connecting Talent With Opportunity.',
  metaDescription:
    'JobConnect256 is a professional employment and recruitment marketplace originating in Uganda, connecting job seekers, employers, recruitment agencies, and organizations.',
  legalEntity: 'JobConnect256 Uganda Ltd',
  headquarters: 'Plot 14 Nakasero Road, 3rd Floor, Kampala, Uganda',
  shortAddress: 'Plot 14 Nakasero Road, Kampala, Uganda',
  phone: '+256 312 480 900',
  supportEmail:
    import.meta.env.VITE_BRAND_SUPPORT_EMAIL ||
    (typeof window !== 'undefined' && window.__JOBCONNECT_ENV__?.VITE_BRAND_SUPPORT_EMAIL) ||
    'support@jobconnect.ug',
  employerEmail:
    import.meta.env.VITE_BRAND_EMPLOYER_EMAIL ||
    (typeof window !== 'undefined' && window.__JOBCONNECT_ENV__?.VITE_BRAND_EMPLOYER_EMAIL) ||
    'employers@jobconnect.ug',
  defaultPreviewUrl: 'https://jobconnect.ug',
  ogImagePath: '/og-preview.jpg',
  faviconPath: '/favicon.svg',
  colors: {
    navy: '#00182D',
    secondaryNavy: '#032542',
    emeraldAccent: '#00E879',
    emeraldReadable: '#047857',
    emeraldDark: '#047857',
  },
} as const;

export interface RouteSeoMeta {
  title: string;
  description: string;
}

export function getRouteSeoMeta(pathname: string): RouteSeoMeta {
  const clean = pathname.split('?')[0].replace(/\/+$/, '') || '/';

  if (clean === '/jobs') {
    return {
      title: `Find Verified Jobs in Uganda | ${BRAND.name}`,
      description: `Browse verified vacancies across Uganda on ${BRAND.name}. Filter by location, sector, employment type, and UGX salary range.`,
    };
  }
  if (clean.startsWith('/jobs/')) {
    return {
      title: `Vacancy Details | ${BRAND.name}`,
      description: `Review full job requirements, UGX compensation, and verified employer details on ${BRAND.name}.`,
    };
  }
  if (clean === '/companies' || clean.startsWith('/companies/')) {
    return {
      title: `Verified Employers & Organizations | ${BRAND.name}`,
      description: `Explore URSB-verified companies, NGOs, and recruitment agencies hiring across Uganda on ${BRAND.name}.`,
    };
  }
  if (clean === '/career-advice') {
    return {
      title: `Career Advice & Guides | ${BRAND.name}`,
      description: `Actionable CV tips, competency interview frameworks, and UGX compensation guides from ${BRAND.name}.`,
    };
  }
  if (clean === '/about') {
    return {
      title: `About ${BRAND.name} — ${BRAND.tagline}`,
      description: BRAND.identity,
    };
  }
  if (clean === '/contact') {
    return {
      title: `Contact ${BRAND.name} | Kampala Support Desk`,
      description: `Reach ${BRAND.name} in Kampala for employer verification, recruitment support, or candidate account help.`,
    };
  }
  if (clean === '/documentation') {
    return {
      title: `Platform Guide & Legal | ${BRAND.name}`,
      description: `Overview of ${BRAND.name} workspaces, legal terms, privacy safeguards, and platform architecture.`,
    };
  }
  if (clean === '/login') {
    return {
      title: `Sign In | ${BRAND.name}`,
      description: `Sign in to your ${BRAND.name} Job Seeker or Employer account.`,
    };
  }
  if (clean.startsWith('/register')) {
    return {
      title: `Create Account | ${BRAND.name}`,
      description: `Register as a Job Seeker or Employer on ${BRAND.name}. ${BRAND.tagline}`,
    };
  }
  if (clean === '/forgot-password' || clean === '/reset-password') {
    return {
      title: `Account Recovery | ${BRAND.name}`,
      description: `Recover or update your ${BRAND.name} account password securely.`,
    };
  }
  if (clean.startsWith('/dashboard/admin')) {
    return {
      title: `Admin Operations | ${BRAND.name}`,
      description: `${BRAND.name} administrative platform management console.`,
    };
  }
  if (
    clean.startsWith('/dashboard/employer') ||
    clean === '/post-job' ||
    clean === '/manage-jobs' ||
    clean === '/applicants' ||
    clean === '/company-profile'
  ) {
    return {
      title: `Employer Workspace | ${BRAND.name}`,
      description: `Manage company verification, job postings, and applicants on ${BRAND.name}.`,
    };
  }
  if (
    clean.startsWith('/dashboard/seeker') ||
    clean === '/applications' ||
    clean === '/wishlist' ||
    clean === '/profile'
  ) {
    return {
      title: `Job Seeker Workspace | ${BRAND.name}`,
      description: `Manage your CV profile, saved vacancies, and applications on ${BRAND.name}.`,
    };
  }
  if (clean === '/notifications') {
    return {
      title: `Notifications | ${BRAND.name}`,
      description: `Review application updates, employer alerts, and workspace notifications on ${BRAND.name}.`,
    };
  }

  return {
    title: BRAND.metaTitle,
    description: BRAND.metaDescription,
  };
}
