import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ContactUsPage: React.FC = () => {
  const { pushToast } = useApp();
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold text-[#08A66A] uppercase tracking-wider">
          Get in Touch
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102A43] mt-1">
          Contact JobConnect Uganda
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2">
          Questions about employer verification, recruitment plans, or candidate accounts? Reach our
          Kampala team directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Office Contact Details */}
        <div className="lg:col-span-5 bg-[#102A43] text-white rounded-2xl p-7 sm:p-8 space-y-6">
          <h2 className="font-display text-xl font-bold">Kampala Headquarters</h2>

          <div className="space-y-4 text-sm text-slate-200">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#08A66A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Physical Address</p>
                <p>Plot 14 Nakasero Road, 3rd Floor, Kampala, Uganda</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#08A66A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Phone & Employer Desk</p>
                <p className="font-mono">+256 312 480 900</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#08A66A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Email Support</p>
                <p>support@jobconnect.ug</p>
                <p className="text-xs text-slate-400 mt-0.5">employers@jobconnect.ug</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#08A66A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Office Hours</p>
                <p>Monday – Friday: 8:00 AM – 5:30 PM EAT</p>
                <p className="text-xs text-slate-400">Saturday: 9:00 AM – 1:00 PM EAT</p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-7 sm:p-8">
          {submitted ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#08A66A] mx-auto" />
              <h2 className="font-display text-2xl font-bold text-[#102A43]">
                Thank You for Reaching Out
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Your inquiry regarding <strong>{topic}</strong> has been logged. Our team will reply
                to <strong>{email}</strong> shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setName('');
                  setEmail('');
                  setMessage('');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-semibold"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-semibold text-[#102A43] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Samuel Mugisha"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#102A43] focus:border-[#08A66A] focus:outline-none"
                  />
                  {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-sm font-semibold text-[#102A43] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.co.ug"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#102A43] focus:border-[#08A66A] focus:outline-none"
                  />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-sm font-semibold text-[#102A43] mb-1.5">
                  Inquiry Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#102A43] bg-white focus:border-[#08A66A] focus:outline-none"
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
                <label htmlFor="contact-message" className="block text-sm font-semibold text-[#102A43] mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can our team assist you?"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#102A43] focus:border-[#08A66A] focus:outline-none"
                />
                {errors.message && <p className="text-xs text-red-600 mt-1">{errors.message}</p>}
              </div>

              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold transition-colors"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
