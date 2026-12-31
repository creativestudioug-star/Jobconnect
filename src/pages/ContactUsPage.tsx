import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Headphones, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND } from '../config/brand';
import { supportService } from '../services/supportService';

export const ContactUsPage: React.FC = () => {
  const { currentPath, currentUser, pushToast, navigate } = useApp();
  const isAdvertiseQuery = /(?:^|[?&])topic=advertise(?:&|$)/i.test(currentPath.split('?')[1] ? `?${currentPath.split('?')[1]}` : '');

  const [name, setName] = useState(currentUser?.fullName || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [topic, setTopic] = useState(
    isAdvertiseQuery
      ? 'Advertise with Us'
      : currentUser?.role === 'employer'
        ? 'Employer Verification & Hiring Plans'
        : 'Job Seeker Support'
  );
  const [companyName, setCompanyName] = useState('');
  const [adPlacement, setAdPlacement] = useState('Full Campaign Package (Banners + Side Rails)');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (isAdvertiseQuery) {
      setTopic('Advertise with Us');
    }
  }, [isAdvertiseQuery]);

  useEffect(() => {
    if (currentUser) {
      setName((prev) => prev || currentUser.fullName || '');
      setEmail((prev) => prev || currentUser.email || '');
    }
  }, [currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (message.trim().length < 15) {
      nextErrors.message = 'Please include at least 15 characters in your message.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const formattedMessage =
        topic === 'Advertise with Us'
          ? [
              companyName.trim() ? `Brand / Company: ${companyName.trim()}` : '',
              `Preferred Ad Format: ${adPlacement}`,
              '',
              message.trim(),
            ]
              .filter(Boolean)
              .join('\n')
          : message.trim();

      const ticket = await supportService.createTicket({
        userId: currentUser?.id,
        name: name.trim(),
        email: email.trim(),
        topic,
        message: formattedMessage,
      });
      setSubmittedRef(ticket.ticketReference);
      pushToast(
        'Support ticket submitted',
        `Reference ${ticket.ticketReference} sent to our support team.`
      );
    } catch (err) {
      pushToast(
        'Could not send message',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Dark Navy Header */}
      <section className="bg-[#00182D] text-white py-8 sm:py-10 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="type-eyebrow text-[#00E879]">Get in Touch</p>
          <h1 className="type-page-title text-white mt-1.5">
            Contact {BRAND.name}
          </h1>
          <p className="type-body text-slate-300 mt-2 max-w-2xl">
            Questions about employer verification, recruitment plans, or candidate accounts? Reach
            our Kampala team directly.
          </p>
        </div>
      </section>

      {/* Main Split Contact Section */}
      <section className="bg-[#F3F6F8] py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Office Contact Details */}
          <div className="lg:col-span-5 min-w-0 bg-[#032542] text-white rounded-xl p-5 sm:p-7 space-y-5">
            <h2 className="type-section-title text-white">Kampala Headquarters</h2>

            <div className="space-y-4 type-support text-slate-200">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Physical Address</p>
                  <p>{BRAND.headquarters}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Phone & Employer Desk</p>
                  <p className="tabular-nums">{BRAND.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Email Support</p>
                  <p>{BRAND.supportEmail}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{BRAND.employerEmail}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Office Hours</p>
                  <p>Monday – Friday: 8:00 AM – 5:30 PM EAT</p>
                  <p className="text-xs text-slate-400">Saturday: 9:00 AM – 1:00 PM EAT</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7 min-w-0 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 sm:p-7">
            {submittedRef ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#047857] mx-auto" />
                <h2 className="type-section-title text-[#00182D]">
                  Thank You for Reaching Out
                </h2>
                <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#047857] tabular-nums">
                  <Headphones className="w-3.5 h-3.5" />
                  Ticket Ref: {submittedRef}
                </p>
                <p className="type-support text-slate-600 max-w-md mx-auto">
                  Your inquiry regarding <strong className="font-semibold">{topic}</strong> has been logged. Our admin support team will
                  reply to <strong className="font-semibold">{email}</strong>
                  {currentUser ? ' and inside your dashboard Support tab.' : ' shortly.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => navigate('/support')}
                      className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn"
                    >
                      Track Replies in Support
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRef(null);
                      setMessage('');
                    }}
                    className="px-5 py-2.5 rounded-lg bg-[#00182D] text-white type-btn"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block type-label text-[#00182D] mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Samuel Mugisha"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#00182D]"
                    />
                    {errors.name && (
                      <p id="contact-name-error" role="alert" className="text-xs text-red-600 mt-1">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block type-label text-[#00182D] mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.co.ug"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#00182D]"
                    />
                    {errors.email && (
                      <p id="contact-email-error" role="alert" className="text-xs text-red-600 mt-1">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block type-label text-[#00182D] mb-1.5"
                  >
                    Inquiry Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] bg-white focus:border-[#00182D]"
                  >
                    <option value="Job Seeker Support">Job Seeker Support</option>
                    <option value="Employer Verification & Hiring Plans">
                      Employer Verification &amp; Hiring Plans
                    </option>
                    <option value="Advertise with Us">Advertise with Us</option>
                    <option value="Report a Listing / Trust & Safety">
                      Report a Listing / Trust &amp; Safety
                    </option>
                    <option value="Partnerships & Press">Partnerships &amp; Press</option>
                  </select>
                </div>

                {topic === 'Advertise with Us' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[#F3F6F8] border border-slate-200/80 p-4">
                    <div>
                      <label
                        htmlFor="contact-company"
                        className="block type-label text-[#00182D] mb-1.5"
                      >
                        Company or Brand Name
                      </label>
                      <input
                        id="contact-company"
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Kampala Motors Ltd"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#00182D]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-ad-format"
                        className="block type-label text-[#00182D] mb-1.5"
                      >
                        Preferred Ad Format
                      </label>
                      <select
                        id="contact-ad-format"
                        value={adPlacement}
                        onChange={(e) => setAdPlacement(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#00182D]"
                      >
                        <option value="Full Campaign Package (Banners + Side Rails)">
                          Full Campaign Package (Banners + Side Rails)
                        </option>
                        <option value="Homepage Side Rails (Desktop)">
                          Homepage Side Rails (Desktop)
                        </option>
                        <option value="Top & Bottom Banner (Mobile + Desktop)">
                          Top &amp; Bottom Banner (Mobile + Desktop)
                        </option>
                        <option value="Pop-Up Overlay (10s Countdown)">
                          Pop-Up Overlay (10s Countdown)
                        </option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block type-label text-[#00182D] mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our team assist you?"
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#00182D]"
                  />
                  {errors.message && (
                    <p id="contact-message-error" role="alert" className="text-xs text-red-600 mt-1">
                      {errors.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] disabled:opacity-60 text-[#00182D] type-btn transition-colors"
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Secondary Support Band */}
      <section className="bg-[#EAF0F4] py-7 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#047857]" />
            <h3 className="text-sm font-semibold text-[#00182D]">
              URSB Employer Verification
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Submit your registration number during Employer Onboarding to unlock your verified
              badge within 24 hours.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-2">
            <CheckCircle2 className="w-5 h-5 text-[#047857]" />
            <h3 className="text-sm font-semibold text-[#00182D]">Candidate CV Help</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Explore our Career Advice guides for Uganda banking, fintech, and NGO CV templates.
            </p>
            <button
              type="button"
              onClick={() => navigate('/career-advice')}
              className="text-xs font-semibold text-[#047857] hover:underline"
            >
              Read Career Guides →
            </button>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-2">
            <Mail className="w-5 h-5 text-[#047857]" />
            <h3 className="text-sm font-semibold text-[#00182D]">Trust & Moderation</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {BRAND.name} never permits employers to charge application fees. Report any suspicious
              post directly on the job page.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
