# JobConnect256 Supabase Setup & Migration Guide

Follow these steps to provision your Supabase PostgreSQL database, Row Level Security (RLS) policies, Storage buckets, and Authentication settings for JobConnect256.

## 1. Environment Variables
Add your Supabase Project URL and public `anon` key (never `service_role`) to your environment:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

## 2. Run SQL Migrations in Order
Open your **Supabase Dashboard -> SQL Editor**, create a new query, and execute each migration file in exact numerical order:

1. **`supabase/migrations/001_core_schema.sql`** — Creates `profiles`, `companies`, `jobs`, `job_applications`, `saved_jobs`, `education`, `experience`, `skills`, `notifications`, `job_alerts`, `reported_jobs`, `employer_subscriptions`, `billing_invoices`, signup provisioning triggers, and anti-escalation security guards.
2. **`supabase/migrations/002_advertisements.sql`** — Creates `advertisements`, `advertisement_analytics`, and atomic `record_ad_impression` / `record_ad_click` RPC functions.
3. **`supabase/migrations/003_rls_and_storage.sql`** — Enables Row Level Security on every table, creates role-based policies (`job_seeker`, `employer`, `admin`), and provisions the 4 Storage buckets (`cv-documents`, `profile-images`, `company-logos`, `advertisements`).
4. **`supabase/migrations/004_promote_admin.sql`** — Promotes `creativestudioug@gmail.com` to `role = 'admin'` and `status = 'active'` (and auto-promotes once email is verified if registered later).
5. **`supabase/migrations/005_interstitial_ads.sql`** — Extends advertisements for timed interstitial pop-ups (image & video creatives, priority, page targeting, daily user frequency caps), adds `ad_settings` for admin-configurable intervals, and expands the `advertisements` bucket for MP4/WebM videos.

## 3. Configure Supabase Authentication URLs & Email Branding
In **Supabase Dashboard -> Authentication -> URL Configuration**:
- Set **Site URL** to your deployed application URL (or `http://localhost:3000` for local dev).
- Add **Redirect URLs**:
  - `https://your-domain.com/login`
  - `https://your-domain.com/reset-password`
  - `http://localhost:3000/login`
  - `http://localhost:3000/reset-password`

In **Supabase Dashboard -> Authentication -> Email Templates**:
- Update the **Confirm signup**, **Reset password**, **Magic link**, and **Change Email Address** subjects and HTML bodies to display **JobConnect256** and tagline *"Connecting Talent With Opportunity."*.
- Keep `{{ .ConfirmationURL }}` intact so verification and password recovery links route back cleanly to `/login` and `/reset-password`.

## 4. Promote Your First Administrator Account
Self-registration never permits assigning the `admin` role via client metadata. Running `supabase/migrations/004_promote_admin.sql` configures `creativestudioug@gmail.com` as an active administrator, or you can run this query directly in the **Supabase SQL Editor**:

```sql
update public.profiles
set role = 'admin',
    status = 'active'
where lower(email) = 'creativestudioug@gmail.com';
```

## 5. Testing Checklist Before Production Deployment
1. Sign up as a Job Seeker, confirm email verification, upload a CV (`cv-documents`) and avatar (`profile-images`), add education/experience/skills, save a job, and submit an application.
2. Sign up as an Employer, verify `companies.verification_status` starts as `'pending'`, update company details and upload a logo (`company-logos`), and verify an unverified employer cannot self-approve listings.
3. Sign in as the promoted Admin, verify the employer, approve the job, create/preview/activate an advertisement, and inspect impressions/clicks/CTR.
4. Confirm private `cv-documents` signed URLs work for the hiring employer and return permission denied for unrelated users.
