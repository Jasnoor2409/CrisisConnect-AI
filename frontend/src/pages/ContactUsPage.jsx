import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { submitContactForm } from '../services/contactService.js';
import {
  PROJECT_TEAM_CONTACTS,
  PROJECT_TEAM_NOTICE,
} from '../config/teamContacts.js';

const extractErrors = (error) => {
  if (error.response?.data?.errors) return error.response.data.errors;
  if (error.response?.data?.message) return { general: error.response.data.message };
  if (error.message) return { general: error.message };
  return { general: 'Failed to submit your message. Please try again.' };
};

export default function ContactUsPage() {
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    subject: '',
    message: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pre-fill name and email if user session resolves after initial mount
  useEffect(() => {
    if (!user) return;
    setFormData((prev) => ({
      ...prev,
      name: prev.name || user.name || '',
      email: prev.email || user.email || '',
    }));
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) setServerError('');
    if (successMessage) setSuccessMessage('');
  };

  const validate = () => {
    const errors = {};
    const name = formData.name.trim();
    const email = formData.email.trim();
    const subject = formData.subject.trim();
    const message = formData.message.trim();

    if (!name) errors.name = 'Full name is required.';
    else if (name.length < 2) errors.name = 'Full name must be at least 2 characters.';

    if (!email) errors.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!subject) errors.subject = 'Subject is required.';
    else if (subject.length < 3) errors.subject = 'Subject must be at least 3 characters.';

    if (!message) errors.message = 'Message is required.';
    else if (message.length < 10) errors.message = 'Message must be at least 10 characters.';

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccessMessage('');

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitContactForm({
        name: formData.name.trim(),
        email: formData.email.trim(),
        subject: formData.subject.trim(),
        message: formData.message.trim(),
      });

      setSuccessMessage(
        res.message || 'Thank you for contacting us. Your message has been received.'
      );
      setFieldErrors({});
      setFormData((prev) => ({
        ...prev,
        subject: '',
        message: '',
      }));
    } catch (err) {
      const errorsMap = extractErrors(err);
      if (errorsMap.general) {
        setServerError(errorsMap.general);
      } else {
        setFieldErrors(errorsMap);
        if (err.response?.data?.message) {
          setServerError(err.response.data.message);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputBaseCls = (hasError) =>
    [
      'w-full rounded-lg px-4 py-2.5 text-sm transition-all duration-200 border focus:outline-none',
      'bg-[var(--color-bg-base)] text-[var(--color-text-primary)]',
      hasError
        ? 'border-[#A52A3A] focus:border-[#A52A3A]'
        : 'border-[var(--color-bg-border)] focus:border-[var(--color-navy)]',
    ].join(' ');

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--color-bg-border)] pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#641E2B]/10 border border-[#641E2B]/25 text-[#641E2B] text-xs font-semibold tracking-wide uppercase">
            Platform Assistance &amp; Inquiries
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Contact Us
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl">
            Reach out to the CrisisConnect AI project team for platform questions, feedback, or technical assistance.
          </p>
        </div>

        <Link
          to="/"
          className="self-start sm:self-auto px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold border border-[#193B63]/35 bg-white text-[#193B63] hover:bg-[#193B63]/10 hover:border-[#193B63] transition-all"
        >
          ← Back to Home
        </Link>
      </div>

      {/* Important Non-Emergency Disclaimer */}
      <div className="rounded-xl border border-[#E6B84A]/70 bg-[#E6B84A]/18 px-4 py-3.5 flex items-start gap-3">
        <svg
          className="w-5 h-5 text-[#7A5000] shrink-0 mt-0.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        <p className="text-xs sm:text-sm font-medium text-[#6E4700] leading-relaxed">
          {PROJECT_TEAM_NOTICE}
        </p>
      </div>

      {/* Two-column Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Project Team Contacts */}
        <section className="lg:col-span-5 rounded-xl border border-[var(--color-bg-border)] bg-[var(--color-bg-surface)] shadow-sm overflow-hidden">
          <div className="bg-[var(--color-header-tint)] border-b border-[var(--color-bg-border)] px-5 py-4 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#641E2B] text-white flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--color-text-primary)]">
                Project Team Contacts
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Direct contact details for platform inquiries
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {PROJECT_TEAM_CONTACTS.map((member) => {
              const initials = member.name
                .split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={member.id}
                  className="rounded-xl border border-[var(--color-bg-border)] bg-[var(--color-bg-base)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#641E2B] text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-[var(--color-text-primary)]">
                          {member.name}
                        </h3>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#193B63]/10 text-[#193B63] border border-[#193B63]/25">
                          {member.role}
                        </span>
                      </div>
                      <p className="text-sm font-mono font-semibold text-[#641E2B]">
                        {member.phone}
                      </p>
                    </div>
                  </div>

                  <a
                    href={member.telHref}
                    aria-label={`Call ${member.name} at ${member.phone}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold bg-[#193B63] text-white hover:bg-[#122B49] transition-all shadow-xs shrink-0"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                    Call Now
                  </a>
                </div>
              );
            })}

            <div className="rounded-lg border border-[var(--color-bg-border)] bg-white p-3.5 text-xs text-[var(--color-text-secondary)] leading-relaxed">
              Reporting an active emergency?{' '}
              <Link
                to="/report-incident"
                className="font-semibold text-[#A52A3A] hover:underline"
              >
                Submit an incident report
              </Link>{' '}
              or contact your local official emergency services immediately.
            </div>
          </div>
        </section>

        {/* Contact Form */}
        <section className="lg:col-span-7 rounded-xl border border-[var(--color-bg-border)] bg-[var(--color-bg-surface)] shadow-sm overflow-hidden">
          <div className="bg-[var(--color-header-tint)] border-b border-[var(--color-bg-border)] px-5 py-4 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#A52A3A] text-white flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--color-text-primary)]">
                Send a Message
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Submit your question or feedback directly to our backend support log
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            {successMessage && (
              <div
                className="mb-5 flex items-start gap-3 rounded-lg border px-4 py-3"
                role="status"
                style={{
                  background: 'rgba(31,110,67,0.10)',
                  borderColor: 'var(--color-success)',
                }}
              >
                <svg
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: 'var(--color-success)' }}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <p className="text-sm font-medium" style={{ color: 'var(--color-success)' }}>
                  {successMessage}
                </p>
              </div>
            )}

            {serverError && (
              <div
                className="mb-5 flex items-start gap-3 rounded-lg border px-4 py-3"
                role="alert"
                style={{
                  background: 'rgba(165,42,58,0.10)',
                  borderColor: 'var(--color-error)',
                }}
              >
                <svg
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: 'var(--color-error)' }}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" strokeLinecap="round" />
                  <line x1="12" y1="16" x2="12.01" y2="16" strokeLinecap="round" />
                </svg>
                <p className="text-sm font-medium" style={{ color: 'var(--color-error)' }}>
                  {serverError}
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-name"
                    className="text-sm font-medium text-[var(--color-text-secondary)]"
                  >
                    Full Name <span className="text-[#A52A3A]">*</span>
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    placeholder="Your full name"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={inputBaseCls(Boolean(fieldErrors.name))}
                  />
                  {fieldErrors.name && (
                    <p className="text-xs text-[#A52A3A]">{fieldErrors.name}</p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-email"
                    className="text-sm font-medium text-[var(--color-text-secondary)]"
                  >
                    Email Address <span className="text-[#A52A3A]">*</span>
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={inputBaseCls(Boolean(fieldErrors.email))}
                  />
                  {fieldErrors.email && (
                    <p className="text-xs text-[#A52A3A]">{fieldErrors.email}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-subject"
                  className="text-sm font-medium text-[var(--color-text-secondary)]"
                >
                  Subject <span className="text-[#A52A3A]">*</span>
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  placeholder="How can our project team help?"
                  value={formData.subject}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  className={inputBaseCls(Boolean(fieldErrors.subject))}
                />
                {fieldErrors.subject && (
                  <p className="text-xs text-[#A52A3A]">{fieldErrors.subject}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-message"
                  className="text-sm font-medium text-[var(--color-text-secondary)]"
                >
                  Message <span className="text-[#A52A3A]">*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  placeholder="Describe your question, feedback, or platform assistance request..."
                  value={formData.message}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  className={inputBaseCls(Boolean(fieldErrors.message))}
                />
                {fieldErrors.message && (
                  <p className="text-xs text-[#A52A3A]">{fieldErrors.message}</p>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[var(--color-text-muted)]">
                  All fields marked with * are required.
                </span>
                <button
                  type="submit"
                  id="contact-submit-btn"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-lg text-sm font-bold bg-[#A52A3A] text-white hover:bg-[#891F2D] disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer inline-flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending...
                    </>
                  ) : (
                    'Submit Message'
                  )}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}

