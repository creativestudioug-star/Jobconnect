# JobConnect256 Architecture & Supabase Backend Guide

## 1. Visual System & Design Tokens

- **Primary Brand Navy**: `#00182D` (`--color-navy`) & `#032542` (`--color-navy-secondary`)
- **Accent Emerald Green**: `#00E879` (`--color-emerald`) & `#08A66A` (accessible light-surface accent)
- **Surface White**: `#FFFFFF` (`--color-surface`)
- **Canvas Light Background**: `#F3F6F8` (`--color-canvas`)
- **Mobile Bottom Navigation**: `#111827` with active `#3B82F6`
- **Typography**: `Manrope` (`400`, `500`, `600`, `700`) across all headings, navigation, body prose, forms, buttons, dashboards, and tabular metrics (`tabular-nums`).

## 2. Application Structure

```text
src/
├── config/
│   └── brand.ts                  # Centralized JobConnect256 brand metadata & route SEO tags
├── components/
│   ├── AdminAdsManager.tsx       # Admin timed pop-up ad CRUD, intervals, preview & analytics
│   ├── InterstitialAdManager.tsx # Global active-browsing timer, page rules & frequency capper
│   ├── InterstitialAdModal.tsx   # Responsive image/video pop-up overlay with Sponsored label
│   ├── ApplyModal.tsx            # Authenticated seeker application modal with private CV upload
│   ├── BrandMark.tsx             # JobConnect256 SVG mark, wordmark, and CompanyLogo
│   ├── DashboardShell.tsx        # Workspace sidebar, notifications popover & mobile bottom bar
│   ├── Footer.tsx             # Public site footer
│   ├── JobCard.tsx            # Reusable job listing card with bookmark & Apply CTA
│   ├── MobileBottomNav.tsx    # Fixed dark mobile bottom bar with safe-area padding
│   ├── Navbar.tsx             # 3-zone top bar + mobile drawer
│   ├── ResilientImage.tsx     # Zero-broken-image wrapper with fallback UI
│   └── ToastContainer.tsx     # Accessible toast alerts
├── context/
│   └── AppContext.tsx         # Auth session listener, route state, and Supabase CRUD actions
├── data/
│   └── constants.ts           # Static Ugandan locations, job categories, search terms & articles
├── lib/
│   └── supabaseClient.ts      # Centralized @supabase/supabase-js client & bucket/table constants
├── pages/
│   ├── AboutUsPage.tsx
│   ├── AdminDashboard.tsx     # Admin KPIs, verification, moderation, ads, plans & ledger
│   ├── AuthPages.tsx          # Login, Seeker/Employer registration, Forgot & Reset password
│   ├── BrowseCompaniesPage.tsx
│   ├── BrowseJobsPage.tsx
│   ├── CareerAdvicePage.tsx
│   ├── CompanyProfilePage.tsx
│   ├── ContactUsPage.tsx
│   ├── DocumentationPage.tsx
│   ├── EmployerDashboard.tsx  # Company setup, logo upload, URSB submit, jobs & signed CV access
│   ├── HomePage.tsx           # Hero, search, categories & featured jobs
│   ├── JobDetailsPage.tsx
│   └── SeekerDashboard.tsx    # Avatar & private CV vault, education/experience/skills, tracker & alerts
├── services/
│   ├── adService.ts           # Advertisement CRUD, ad_settings, Storage uploads & RPCs
│   ├── adValidation.ts        # Ad image/video, URL, schedule, page & interval validation
│   ├── authService.ts         # Supabase Auth sign-in, sign-up, verification & password recovery
│   ├── fileValidation.ts      # CV (PDF/DOC/DOCX) and image (PNG/JPG/JPEG/WebP) validation
│   ├── repository.ts          # UGX currency formatters & profile completion calculator
│   └── supabaseDataService.ts # PostgreSQL queries & Storage operations for all roles
└── types/
    └── database.ts            # Normalized PostgreSQL/Supabase entity interfaces
```

## 3. Routing Map

### Public Website Pages
1. `/` — Homepage
2. `/jobs` — Browse Jobs
3. `/jobs/:id` — Job Details
4. `/companies` — Browse Companies
5. `/companies/:id` — Company Profile
6. `/career-advice` — Career Advice
7. `/about` — About Us
8. `/contact` — Contact Us
9. `/login` — Sign In (Email verification resend supported)
10. `/register/seeker` — Job Seeker Registration
11. `/register/employer` — Employer Registration
12. `/forgot-password` — Request Password Reset
13. `/reset-password` — Complete Password Reset
14. `/documentation` — Platform Documentation

### Role-Protected Workspace Routes
- `/dashboard/seeker`, `/wishlist`, `/profile` — Protected for `job_seeker`
- `/dashboard/employer`, `/post-job` — Protected for `employer`
- `/dashboard/admin` — Protected for `admin`

## 4. Supabase Database, RLS & Storage Setup

1. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` (never expose `service_role`).
2. Execute the ordered SQL migrations in the Supabase SQL Editor:
   - `supabase/migrations/001_core_schema.sql`
   - `supabase/migrations/002_advertisements.sql`
   - `supabase/migrations/003_rls_and_storage.sql`
   - `supabase/migrations/004_promote_admin.sql`
   - `supabase/migrations/005_interstitial_ads.sql`
3. See `supabase/README.md` for Auth Redirect URL configuration and initial administrator promotion instructions.
