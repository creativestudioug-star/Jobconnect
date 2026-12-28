import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileText, Lock, Upload, X } from 'lucide-react';
import { Company, JobApplication, JobListing } from '../types/database';
import { useApp } from '../context/AppContext';
import { BRAND } from '../config/brand';
import { validateCvFile } from '../services/fileValidation';

interface ApplyModalProps {
  job: JobListing | null;
  company?: Company;
  onClose: () => void;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 7 && digits.length <= 16;
}

export const ApplyModal: React.FC<ApplyModalProps> = ({ job, company, onClose }) => {
  const { currentUser, seekerProfile, applications, submitApplication, navigate } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [selectedCvName, setSelectedCvName] = useState('');
  const [pendingCvFile, setPendingCvFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedApp, setSubmittedApp] = useState<JobApplication | null>(null);

  const existingApplication = useMemo(
    () =>
      job && currentUser
        ? applications.find((a) => a.jobId === job.id && a.seekerId === currentUser.id)
        : undefined,
    [applications, currentUser, job]
  );

  const savedCvName =
    seekerProfile.cvFileName && seekerProfile.cvStoragePath
      ? seekerProfile.cvFileName
      : currentUser?.cvFileName && currentUser?.cvStoragePath
        ? currentUser.cvFileName
        : '';

  useEffect(() => {
    if (!job) return;
    setFullName(seekerProfile.fullName || currentUser?.fullName || '');
    setEmail(seekerProfile.email || currentUser?.email || '');
    setPhone(seekerProfile.phone || currentUser?.phone || '');
    setSelectedCvName(savedCvName);
    setPendingCvFile(null);
    setCoverNote('');
    setError('');
    setSubmittedApp(null);
  }, [
    job,
    seekerProfile.fullName,
    seekerProfile.email,
    seekerProfile.phone,
    savedCvName,
    currentUser?.fullName,
    currentUser?.email,
    currentUser?.phone,
  ]);

  useEffect(() => {
    if (!job) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [job, submitting, onClose]);

  if (!job) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateCvFile(file);
    if (!validation.valid) {
      setError(validation.error || 'Invalid CV file.');
      return;
    }
    setError('');
    setPendingCvFile(file);
    setSelectedCvName(file.name);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (existingApplication) {
      setError('You have already applied for this vacancy.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Enter a valid phone number (at least 7 digits).');
      return;
    }
    if (!pendingCvFile && !savedCvName) {
      setError('Please upload your CV in PDF or DOCX format (max 5 MB).');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const created = await submitApplication({
        jobId: job.id,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        coverNote: coverNote.trim(),
        cvFileName: selectedCvName || undefined,
        replacementCvFile: pendingCvFile ?? undefined,
      });
      if (created) {
        setSubmittedApp(created);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102A43]/60 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full max-h-[90dvh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex items-start justify-between gap-3 sticky top-0 bg-white z-10">
          <div className="min-w-0">
            <p className="type-eyebrow text-[#047857]">Submit Application</p>
            <h2
              id="apply-modal-title"
              className="type-card-title text-lg text-[#00182D] mt-1 break-words"
            >
              {job.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 break-words">
              {company?.name} · {job.location} · {job.salaryDisplay}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application modal"
            className="p-2 rounded-lg text-slate-400 hover:text-[#102A43] hover:bg-slate-100 transition-colors shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!currentUser ? (
          <div className="p-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#EAF8F2] text-[#047857] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#00182D]">
              Sign in as a Job Seeker to Apply
            </h3>
            <p className="type-support text-slate-600 max-w-md mx-auto">
              Create a free {BRAND.name} candidate account or sign in to submit your CV and track
              shortlisting status in real time.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/login');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-sm font-semibold min-h-[44px]"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/register/seeker');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] text-white text-sm font-semibold min-h-[44px]"
              >
                Create Seeker Account
              </button>
            </div>
          </div>
        ) : currentUser.role !== 'job_seeker' && currentUser.role !== 'employer' ? (
          <div className="p-7 text-center space-y-4">
            <h3 className="font-display text-lg font-bold text-[#102A43]">
              Applicant Account Required
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              You are currently signed in with an <strong>{currentUser.role}</strong> account.
              Sign in with a Job Seeker or Employer profile to submit applications.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-semibold min-h-[44px]"
            >
              Close
            </button>
          </div>
        ) : submittedApp ? (
          <div className="p-6 sm:p-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#EAF8F2] text-[#047857] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[#00182D]">
                Application Submitted
              </h3>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                Reference:{' '}
                <span className="font-mono font-semibold text-[#102A43]">
                  {submittedApp.applicationReference}
                </span>
              </p>
            </div>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Your CV (<span className="font-medium text-[#102A43]">{submittedApp.cvFileName}</span>)
              has been stored securely for <strong>{company?.name || 'the employer'}</strong>.
              {submittedApp.emailDeliveryStatus === 'sent'
                ? ' An application email was dispatched directly to the employer.'
                : submittedApp.emailDeliveryStatus === 'skipped'
                  ? ' Your application is live in the employer dashboard.'
                  : ' Your application is saved in the employer dashboard; email notification can be retried by the employer.'}
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/applications');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] text-white text-sm font-semibold min-h-[44px]"
              >
                View My Applications
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold min-h-[44px]"
              >
                Done
              </button>
            </div>
          </div>
        ) : existingApplication ? (
          <div className="p-6 sm:p-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#EAF8F2] text-[#047857] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#00182D]">
              Already Applied
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              You submitted an application for this position on{' '}
              <span className="font-mono">{existingApplication.appliedAt}</span> (Ref:{' '}
              <span className="font-mono font-semibold text-[#102A43]">
                {existingApplication.applicationReference}
              </span>
              ). Current status:{' '}
              <strong className="capitalize">{existingApplication.status.replace('_', ' ')}</strong>.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/applications');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-semibold min-h-[44px]"
              >
                Track in My Applications
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-semibold min-h-[44px]"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label htmlFor="apply-full-name" className="block type-label text-[#00182D] mb-1">
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="apply-full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#102A43] focus:border-[#047857] focus:outline-none min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="apply-email" className="block type-label text-[#00182D] mb-1">
                  Email Address <span className="text-red-600">*</span>
                </label>
                <input
                  id="apply-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#102A43] focus:border-[#047857] focus:outline-none min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="apply-phone" className="block type-label text-[#00182D] mb-1">
                  Phone Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="apply-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="+256 700 000000"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#102A43] focus:border-[#047857] focus:outline-none min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label className="block type-label text-[#00182D] mb-1.5">
                CV Upload (PDF or DOCX, max 5 MB) <span className="text-red-600">*</span>
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#EAF8F2] text-[#047857] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#102A43] truncate">
                      {selectedCvName || 'No CV selected'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {pendingCvFile
                        ? `${Math.max(1, Math.round(pendingCvFile.size / 1024))} KB · Ready to upload`
                        : selectedCvName
                          ? 'Using your saved CV on file (or upload a new one)'
                          : 'Accepted formats: PDF or DOCX (max 5 MB)'}
                    </p>
                  </div>
                </div>
                <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#102A43] hover:bg-slate-50 shrink-0 min-h-[40px]">
                  <Upload className="w-3.5 h-3.5" />
                  {selectedCvName ? 'Replace CV' : 'Upload CV'}
                  <input
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="cover-note" className="block type-label text-[#00182D] mb-1.5">
                Cover Letter <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <textarea
                id="cover-note"
                rows={4}
                value={coverNote}
                onChange={(e) => {
                  setCoverNote(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Write a brief note introducing yourself and highlighting relevant experience..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#102A43] focus:border-[#047857] focus:outline-none"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#047857] hover:bg-[#036348] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
              >
                {submitting ? 'Submitting Application...' : 'Submit Application'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
