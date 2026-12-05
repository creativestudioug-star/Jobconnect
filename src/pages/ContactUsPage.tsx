import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ContactUsPage: React.FC = () => {
  const { pushToast, navigate } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Job Seeker Support');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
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
    setSubmitted(true);
    pushToast('Message received', 'Our Kampala support desk will respond within 1 business day.');
  };

  return (
    <div>
      {/* Dark Navy Header */}
      <section className="bg-[#00182D] text-white py-8 sm:py-10 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold text-[#00E879] uppercase tracking-wider">Get in Touch</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold mt-1">
            Contact JobConnect Uganda
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-2xl">
            Questions about employer verification, recruitment plans, or candidate accounts? Reach
            our Kampala team directly.
          </p>
        </div>
      </section>

      {/* Main Split Contact Section */}
      <section className="bg-[#F3F6F8] py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Office Contact Details */}
          <div className="lg:col-span-5 bg-[#032542] text-white rounded-xl p-6 sm:p-7 space-y-5">
            <h2 className="font-display text-xl font-bold">Kampala Headquarters</h2>

            <div className="space-y-4 text-sm text-slate-200">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Physical Address</p>
                  <p>Plot 14 Nakasero Road, 3rd Floor, Kampala, Uganda</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Phone & Employer Desk</p>
                  <p className="font-mono">+256 312 480 900</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#00E879] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Email Support</p>
                  <p>support@jobconnect.ug</p>
                  <p className="text-xs text-slate-400 mt-0.5">employers@jobconnect.ug</p>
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
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs p-6 sm:p-7">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#047857] mx-auto" />
                <h2 className="font-display text-2xl font-bold text-[#00182D]">
                  Thank You for Reaching Out
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Your inquiry regarding <strong>{topic}</strong> has been logged. Our team will
                  reply to <strong>{email}</strong> shortly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#00182D] text-white text-sm font-semibold"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-semibold text-[#00182D] mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Samuel Mugisha"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#00182D] focus:outline-none"
                    />
                    {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-semibold text-[#00182D] mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.co.ug"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#00182D] focus:outline-none"
                    />
                    {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-sm font-semibold text-[#00182D] mb-1.5"
                  >
                    Inquiry Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] bg-white focus:border-[#00182D] focus:outline-none"
                  >
                    <option value="Job Seeker Support">Job Seeker Support</option>
                    <option value="Employer Verification & Hiring Plans">
                      Employer Verification & Hiring Plans
                    </option>
                    <option value="Report a Listing / Trust & Safety">
                      Report a Listing / Trust & Safety
                    </option>
                    <option value="Partnerships & Press">Partnerships & Press</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-semibold text-[#00182D] mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our team assist you?"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#00182D] focus:outline-none"
                  />
                  {errors.message && <p className="text-xs text-red-600 mt-1">{errors.message}</p>}
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] text-sm font-bold transition-colors"
                >
                  Send Message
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
            <h3 className="font-display text-sm font-bold text-[#00182D]">
              URSB Employer Verification
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Submit your registration number during Employer Onboarding to unlock your verified
              badge within 24 hours.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-2">
            <CheckCircle2 className="w-5 h-5 text-[#047857]" />
            <h3 className="font-display text-sm font-bold text-[#00182D]">Candidate CV Help</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Explore our Career Advice guides for Uganda banking, fintech, and NGO CV templates.
            </p>
            <button
              type="button"
              onClick={() => navigate('/career-advice')}
              className="text-xs font-bold text-[#047857] hover:underline"
            >
              Read Career Guides →
            </button>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-2">
            <Mail className="w-5 h-5 text-[#047857]" />
            <h3 className="font-display text-sm font-bold text-[#00182D]">Trust & Moderation</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              JobConnect never permits employers to charge application fees. Report any suspicious
              post directly on the job page.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
