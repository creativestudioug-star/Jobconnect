import React from 'react';
import { BookOpen, Layers, Scale, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND } from '../config/brand';

export const DocumentationPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <div>
      <section className="bg-[#00182D] text-white py-8 sm:py-10 border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="type-eyebrow text-[#00E879]">
            {BRAND.name} Platform Guide
          </p>
          <h1 className="type-page-title text-white mt-1.5">
            Architecture & Feature Documentation
          </h1>
          <p className="type-body text-slate-300 mt-2 max-w-2xl">
            Complete overview of {BRAND.name}’s public web portal, Job Seeker workspace, Employer
            hiring suite, and legal terms.
          </p>
        </div>
      </section>

      <section className="bg-[#F3F6F8] py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-6 space-y-3">
            <BookOpen className="w-6 h-6 text-[#047857]" />
            <h2 className="type-card-title text-[#00182D]">
              1. Public Recruitment Portal
            </h2>
            <p className="type-support text-slate-600">
              Includes Browse Jobs (keyword, location, category, type, UGX salary filter), Job
              Details (with Apply modal and Report button), Browse Companies, Company Profile,
              Career Advice, About Us, Contact Us, and verified account sign-in flows.
            </p>
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="text-xs font-semibold text-[#047857] hover:underline"
            >
              Open Browse Jobs →
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-6 space-y-3">
            <Users className="w-6 h-6 text-[#047857]" />
            <h2 className="type-card-title text-[#00182D]">
              2. Job Seeker Dashboard
            </h2>
            <p className="type-support text-slate-600">
              Protected <code className="text-xs font-medium">job_seeker</code> workspace with profile
              completion meter, avatar & private CV upload, education/experience/skills editor,
              saved vacancies, live application tracking, and custom job alerts.
            </p>
            <button
              type="button"
              onClick={() => navigate('/dashboard/seeker')}
              className="text-xs font-semibold text-[#047857] hover:underline"
            >
              Open Seeker Dashboard →
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-6 space-y-3">
            <Layers className="w-6 h-6 text-[#047857]" />
            <h2 className="type-card-title text-[#00182D]">
              3. Employer Dashboard
            </h2>
            <p className="type-support text-slate-600">
              Protected <code className="text-xs font-medium">employer</code> suite for company
              profile management, logo upload, URSB verification submission, vacancy publishing,
              applicant shortlisting/rejection, and signed-URL CV access.
            </p>
            <button
              type="button"
              onClick={() => navigate('/dashboard/employer')}
              className="text-xs font-semibold text-[#047857] hover:underline"
            >
              Open Employer Dashboard →
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-6 space-y-3">
            <ShieldCheck className="w-6 h-6 text-[#047857]" />
            <h2 className="type-card-title text-[#00182D]">
              4. Role Protection & Data Security
            </h2>
            <p className="type-support text-slate-600">
              Every protected workspace enforces verified authentication, strict role-based routing,
              access security policies, and private signed URLs for candidate CV documents.
            </p>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="text-xs font-semibold text-[#047857] hover:underline"
            >
              Create Verified Account →
            </button>
          </div>

          <div className="md:col-span-2 bg-white rounded-xl border border-slate-200/90 shadow-xs p-6 space-y-3">
            <Scale className="w-6 h-6 text-[#047857]" />
            <h2 className="type-card-title text-[#00182D]">
              5. Legal Notice, Terms of Service & Privacy Policy
            </h2>
            <p className="type-support text-slate-600">
              {BRAND.name} is operated by {BRAND.legalEntity} ({BRAND.headquarters}). Employers are
              strictly prohibited from charging candidates application or placement fees. Candidate
              CVs and personal records are stored securely with private access controls and used
              solely for verified recruitment workflows. For legal or data-privacy inquiries, contact{' '}
              <span className="font-medium text-[#00182D]">{BRAND.supportEmail}</span>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
