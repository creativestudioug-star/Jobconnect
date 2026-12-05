import React from 'react';
import { BookOpen, Database, Layers, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DocumentationPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="bg-[#102A43] text-white rounded-2xl p-8">
        <p className="text-xs font-semibold text-[#08A66A] uppercase tracking-wider">
          JobConnect Platform Guide
        </p>
        <h1 className="font-display text-3xl font-bold mt-1">
          Architecture & Feature Documentation
        </h1>
        <p className="text-sm text-slate-300 mt-2 max-w-2xl leading-relaxed">
          Complete overview of JobConnect’s public web portal, Job Seeker workspace, Employer hiring
          suite, Administrator console, and live Supabase backend integration.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <BookOpen className="w-6 h-6 text-[#08A66A]" />
          <h2 className="font-display text-lg font-bold text-[#102A43]">1. Public Recruitment Portal</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Includes Browse Jobs (keyword, location, category, type, UGX salary filter), Job
            Details (with Apply modal and Report button), Browse Companies, Company Profile, Career
            Advice, About Us, Contact Us, and verified Supabase Auth flows.
          </p>
          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className="text-xs font-semibold text-[#08A66A] hover:underline"
          >
            Open Browse Jobs →
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <Users className="w-6 h-6 text-[#08A66A]" />
          <h2 className="font-display text-lg font-bold text-[#102A43]">2. Job Seeker Dashboard</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Protected <code className="font-mono text-xs">job_seeker</code> workspace with profile
            completion meter, avatar & private CV upload, education/experience/skills editor, saved
            vacancies, live application tracking, and custom job alerts.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard/seeker')}
            className="text-xs font-semibold text-[#08A66A] hover:underline"
          >
            Open Seeker Dashboard →
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <Layers className="w-6 h-6 text-[#08A66A]" />
          <h2 className="font-display text-lg font-bold text-[#102A43]">3. Employer Dashboard</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Protected <code className="font-mono text-xs">employer</code> suite for company profile
            management, logo upload, URSB verification submission, vacancy publishing, applicant
            shortlisting/rejection, and signed-URL CV access.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard/employer')}
            className="text-xs font-semibold text-[#08A66A] hover:underline"
          >
            Open Employer Dashboard →
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <ShieldCheck className="w-6 h-6 text-[#08A66A]" />
          <h2 className="font-display text-lg font-bold text-[#102A43]">4. Administrator Console</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Protected <code className="font-mono text-xs">admin</code> console for URSB employer
            verification, job moderation, user status governance, reported jobs resolution,
            subscriptions, invoices, and advertisement management.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard/admin')}
            className="text-xs font-semibold text-[#08A66A] hover:underline"
          >
            Open Admin Console →
          </button>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="w-5 h-5 text-[#08A66A]" />
          <h2 className="font-display text-xl font-bold text-[#102A43]">
            Supabase PostgreSQL, RLS & Storage Buckets
          </h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          All database operations run through <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">src/lib/supabaseClient.ts</code>,{' '}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">src/services/authService.ts</code>,{' '}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">src/services/supabaseDataService.ts</code>, and{' '}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">src/services/adService.ts</code>{' '}
          with Row Level Security enabled on every table and private signed URLs for candidate CVs.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2 text-xs font-mono text-[#102A43]">
          {[
            'profiles',
            'companies',
            'jobs',
            'job_applications',
            'saved_jobs',
            'education',
            'experience',
            'skills',
            'advertisements',
            'advertisement_analytics',
            'notifications',
            'job_alerts',
            'reported_jobs',
            'employer_subscriptions',
            'billing_invoices',
          ].map((table) => (
            <div key={table} className="bg-[#F4F7FA] border border-slate-200 rounded-lg px-3 py-2">
              {table}
            </div>
          ))}
        </div>

        <div className="pt-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Supabase Storage Buckets
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono text-[#102A43]">
            <div className="bg-[#EAF8F2] border border-[#08A66A]/30 rounded-lg px-3 py-2">
              cv-documents (private)
            </div>
            <div className="bg-[#F4F7FA] border border-slate-200 rounded-lg px-3 py-2">
              profile-images
            </div>
            <div className="bg-[#F4F7FA] border border-slate-200 rounded-lg px-3 py-2">
              company-logos
            </div>
            <div className="bg-[#F4F7FA] border border-slate-200 rounded-lg px-3 py-2">
              advertisements
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
