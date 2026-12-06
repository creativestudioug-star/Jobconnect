# JobConnect256 — Connecting Talent With Opportunity.

JobConnect256 is a professional employment and recruitment marketplace originating in Uganda, designed to connect job seekers, employers, recruitment agencies and organizations. Built with React, TypeScript, Vite, Tailwind CSS, Lucide icons, and Supabase (PostgreSQL, Auth, Row Level Security, and Storage).

## Core Modules

### 1. Public Recruitment Website
- **Homepage**: Hero search bar with Ugandan locations, popular job searches, live platform statistics, Job Categories sidebar, Featured vacancies, and Career Promotion panel.
- **Browse Jobs & Job Details**: Multi-facet filtering (keyword, Ugandan city, category, employment type, UGX salary band, sort order), loading skeletons, empty states, Apply modal with CV validation, Save bookmark, and Report Listing workflow.
- **Companies Directory & Company Profiles**: Browse registered Ugandan employers, inspect URSB verification status, company logos, benefits, mission, and live open roles.
- **Career Advice, About Us, Contact Us & Auth**: Editorial career guides, validated contact form, Login, Job Seeker Registration, Employer Registration, Email Verification, Forgot Password, and Password Reset.

### 2. Job Seeker Dashboard (`/dashboard/seeker`)
- Protected for `job_seeker` accounts
- Dynamic profile completion meter and checklist
- Profile photo upload (`profile-images`) and private CV vault (`cv-documents`, `.pdf`/`.doc`/`.docx` up to 5 MB)
- Dedicated Education, Experience, and Skills editors
- Personalized job recommendations and saved jobs list
- Multi-stage application status tracker (`Submitted` → `Under Review` → `Shortlisted` → `Interview`)
- Custom job alerts manager, real-time notifications, and password update settings

### 3. Employer Dashboard (`/dashboard/employer`)
- Protected for `employer` accounts
- Company profile setup, logo upload (`company-logos`), and URSB verification submission
- Recruitment statistics and hiring pipeline breakdown
- Validated Post a Job form with UGX compensation ranges and vacancy management (`Active`, `Paused`, `Closed`)
- Applicant review workspace with cover note inspection, short-lived signed-URL CV downloads from the private `cv-documents` bucket, and Shortlist / Reject actions

### 4. Administrator Console (`/dashboard/admin`)
- Protected for `admin` accounts
- Platform KPIs (Total Users, Employers, Active Jobs, Applications, Shortlist Conversion)
- URSB Employer Verification queue and Job Approval moderation
- User Management (search, role filter, suspend/reactivate)
- Reported Jobs resolution queue
- Timed Pop-Up Advertisement Management & Analytics (create/edit/pause/archive/delete campaigns, PNG/JPG/JPEG/WebP image and MP4/WebM video upload to `advertisements` bucket, configurable initial delay & repeat intervals, page targeting, priority, daily user frequency caps, live Desktop/Mobile modal preview, schedule enforcement, and impressions/clicks/CTR tracking)
- Employer Subscription plan assignment and Invoice Billing Ledger

## Local Setup & Supabase Migrations

1. Copy `.env.example` to `.env` and populate `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Execute the ordered SQL migration files in `supabase/migrations/` (`001` through `005`) in your Supabase SQL Editor (see `supabase/README.md`).
3. Run the development server:

```bash
npm install
npm run dev
```

See `docs/ARCHITECTURE.md` and `supabase/README.md` for full schema, RLS, and storage setup details.
