import React, { useEffect, useState } from 'react';
import { FileText, Lock, Upload, X } from 'lucide-react';
import { Company, JobListing } from '../types/database';
import { useApp } from '../context/AppContext';
import { validateCvFile } from '../services/fileValidation';

interface ApplyModalProps {
  job: JobListing | null;
  company?: Company;
  onClose: () => void;
}

export const ApplyModal: React.FC<ApplyModalProps> = ({ job, company, onClose }) => {
  const { currentUser, seekerProfile, submitApplication, navigate } = useApp();
  const [coverNote, setCoverNote] = useState('');
  const [selectedCvName, setSelectedCvName] = useState('');
  const [pendingCvFile, setPendingCvFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!job) return;
    setSelectedCvName(seekerProfile.cvFileName || '');
    setPendingCvFile(null);
    setError('');
    setCoverNote(
      `Dear ${company?.name || 'Hiring'} Team,\n\nI am excited to apply for the ${job.title} role. With ${seekerProfile.yearsExperience}+ years of experience in ${seekerProfile.preferredCategory}, I am eager to contribute to your team in ${job.location || 'Uganda'}.`
    );
  }, [job, company?.name, seekerProfile.cvFileName, seekerProfile.yearsExperience, seekerProfile.preferredCategory]);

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
    if (!selectedCvName && !pendingCvFile) {
      setError('Please upload your CV (PDF, DOC, or DOCX) before submitting.');
      return;
    }
    if (coverNote.trim().length < 25) {
      setError('Please write a brief cover note (at least 25 characters) explaining your fit.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const ok = await submitApplication(
        job.id,
        coverNote,
        selectedCvName || undefined,
        pendingCvFile ?? undefined
      );
      if (ok) {
        onClose();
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
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#08A66A] uppercase tracking-wider">
              Submit Application
            </p>
            <h2
              id="apply-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#102A43] mt-1 break-words"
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
            <div className="w-12 h-12 rounded-xl bg-[#EAF8F2] text-[#08A66A] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#102A43]">
              Sign in as a Job Seeker to Apply
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Create a free JobConnect candidate account or sign in to submit your CV and track
              shortlisting status in real time.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/login');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#0B1F33] text-white text-sm font-semibold"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/register/seeker');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold"
              >
                Create Seeker Account
              </button>
            </div>
          </div>
        ) : currentUser.role !== 'job_seeker' ? (
          <div className="p-7 text-center space-y-4">
            <h3 className="font-display text-lg font-bold text-[#102A43]">
              Job Seeker Account Required
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              You are currently signed in with an <strong>{currentUser.role}</strong> account.
              Sign in with a Job Seeker profile to submit candidate applications.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-semibold"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#102A43]">Candidate Profile</label>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/dashboard/seeker');
                  }}
                  className="text-xs font-medium text-[#08A66A] hover:underline"
                >
                  Edit Profile
                </button>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200/80 text-sm">
                <p className="font-semibold text-[#102A43]">{seekerProfile.fullName}</p>
                <p className="text-slate-600 text-xs mt-0.5">
                  {seekerProfile.email} · {seekerProfile.phone || 'No phone'} · {seekerProfile.location}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#102A43] mb-1.5">
                Attached CV / Resume
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#EAF8F2] text-[#08A66A] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#102A43] truncate">
                      {selectedCvName || 'No CV uploaded yet'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {pendingCvFile
                        ? 'New CV will be uploaded securely on submit'
                        : 'Private PDF, DOC, or DOCX (max 5 MB)'}
                    </p>
                  </div>
                </div>
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50 shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {selectedCvName ? 'Replace CV' : 'Upload CV'}
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="cover-note" className="block text-sm font-semibold text-[#102A43] mb-1.5">
                Cover Note to Hiring Manager
              </label>
              <textarea
                id="cover-note"
                rows={4}
                value={coverNote}
                onChange={(e) => {
                  setCoverNote(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Summarize your relevant skills, experience, and availability..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#102A43] focus:border-[#08A66A] focus:outline-none"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-red-600" role="alert">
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
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
              >
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
