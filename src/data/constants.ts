import { CareerArticle } from '../types/database';

export const HERO_IMAGE_URL = '/src/assets/images/hero_kampala_workspace_1796396840076.jpg';
export const CAREER_BANNER_IMAGE_URL = '/src/assets/images/career_promotion_banner_1796396839769.jpg';
export const EMPLOYER_AVATAR_URL = '/src/assets/images/avatar_employer_lead_1796396840257.jpg';
export const SEEKER_AVATAR_URL = '/src/assets/images/avatar_seeker_profile_1796396839505.jpg';

export const UGANDA_LOCATIONS = [
  'All Locations',
  'Kampala',
  'Entebbe',
  'Jinja',
  'Mbarara',
  'Gulu',
  'Mbale',
  'Lira',
  'Fort Portal',
  'Remote Uganda',
] as const;

export const JOB_CATEGORIES = [
  'Engineering & IT',
  'Finance & Banking',
  'Telecom & Mobile Money',
  'Healthcare & NGOs',
  'Agriculture & Agribusiness',
  'Energy & Infrastructure',
  'Sales & Marketing',
  'Operations & Logistics',
] as const;

export const POPULAR_SEARCHES = [
  'Software Engineer',
  'Accountant',
  'Mobile Money',
  'Civil Engineer',
  'Agronomist',
  'Product Manager',
] as const;

export const CAREER_ARTICLES: CareerArticle[] = [
  {
    id: 'art-1',
    slug: 'uganda-tech-and-fintech-cv-guide',
    title: 'How to Structure a High-Impact CV for Uganda’s Banking & Fintech Employers',
    category: 'CV & Applications',
    author: 'Prossy Namukasa',
    authorRole: 'Talent Acquisition Lead, Kampala',
    publishedAt: 'Nov 28, 2026',
    readTime: '5 min read',
    excerpt:
      'Recruiters at Kampala banks and fintechs spend under 45 seconds on a first CV scan. Learn how to quantify impact in UGX and highlight compliance or technical delivery.',
    imageUrl: '/src/assets/images/career_article_cv_1796396839906.jpg',
    content: [
      'Across Uganda’s growing financial services and mobile-money sector, hiring managers review hundreds of CVs for every mid-level analyst or software engineering role. Generic duty lists rarely advance to the shortlist.',
      'Lead with a two-sentence career summary mentioning your years of experience, core domain (for example, SACCO core banking, MTN MoMo API integration, or IFRS reporting), and city availability.',
      'Replace vague statements like "Handled customer loans" with measurable outcomes: "Managed a UGX 2.4B SME lending portfolio across Central Region with 98.2% on-time recovery."',
      'Keep formatting clean without dense decorative tables so Applicant Tracking Systems and HR reviewers on mobile can read your CV effortlessly.',
    ],
  },
  {
    id: 'art-2',
    slug: 'ace-competency-interviews-kampala',
    title: 'Mastering Competency Interviews Across NGOs, Telecoms, and Energy Firms',
    category: 'Interview Prep',
    author: 'Ronald Kiggundu',
    authorRole: 'Senior HR Advisor',
    publishedAt: 'Nov 19, 2026',
    readTime: '6 min read',
    excerpt:
      'Structured behavioural panels are standard at major Ugandan employers. Use the STAR framework with locally relevant project examples to stand out.',
    imageUrl: '/src/assets/images/career_article_interview_1796396840259.jpg',
    content: [
      'Whether you are interviewing at an international NGO in Kololo or an engineering contractor in Hoima, interviewers look for evidence of past problem-solving under real constraints.',
      'Prepare four concise STAR stories (Situation, Task, Action, Result) covering stakeholder conflict, tight field deadlines, regulatory compliance, and cross-functional teamwork.',
      'Research the organization’s Uganda footprint beforehand. Mentioning specific product launches, community initiatives, or regional operations demonstrates genuine preparation.',
    ],
  },
  {
    id: 'art-3',
    slug: 'negotiating-ugx-salary-and-benefits',
    title: 'Understanding Gross vs. Net UGX Compensation, PAYE, and NSSF Benefits',
    category: 'Compensation & Growth',
    author: 'Sarah Atim',
    authorRole: 'Compensation Specialist',
    publishedAt: 'Nov 08, 2026',
    readTime: '4 min read',
    excerpt:
      'Evaluate total compensation beyond monthly take-home pay—including medical insurance for dependents, NSSF employer contributions, and annual performance bonuses.',
    imageUrl: '/src/assets/images/career_promotion_banner_1796396839769.jpg',
    content: [
      'When comparing job offers in Uganda, clarify whether quoted figures are gross monthly UGX or net pay after PAYE and 5% employee NSSF deductions.',
      'Many leading employers offer substantial non-cash value: comprehensive inpatient/outpatient family medical cover, airtime/data allowances, transport stipends, and SACCO matching.',
      'Benchmark your expectations against industry averages and negotiate respectfully using documented market impact rather than personal expenses.',
    ],
  },
  {
    id: 'art-4',
    slug: 'transitioning-into-agritech-and-logistics',
    title: 'Fast-Growing Career Paths in Uganda’s Agri-Tech and Logistics Supply Chains',
    category: 'Market Insights',
    author: 'Emmanuel Byaruhanga',
    authorRole: 'East Africa Workforce Analyst',
    publishedAt: 'Oct 30, 2026',
    readTime: '5 min read',
    excerpt:
      'Upcountry hubs like Mbarara, Jinja, and Gulu are seeing rising demand for supply chain coordinators, field agronomists, and data-driven operations leads.',
    imageUrl: '/src/assets/images/hero_kampala_workspace_1796396840076.jpg',
    content: [
      'Digital platforms linking smallholder farmers to commercial buyers have created hybrid roles blending field agronomy, mobile data collection, and cold-chain logistics.',
      'Professionals willing to lead regional hubs outside Kampala often advance into management faster while gaining broad operational ownership.',
    ],
  },
];
