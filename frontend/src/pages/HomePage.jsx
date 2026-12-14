import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const KEY_FEATURES = [
  {
    title: 'Secure User Authentication',
    description:
      'Account registration with welcome confirmation and two-factor email OTP verification on sign-in using JWT session tokens.',
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    ),
  },
  {
    title: 'Emergency Incident Reporting',
    description:
      'Structured incident intake capturing title, emergency category, severity level, and detailed situational descriptions.',
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    ),
  },
  {
    title: 'Location-Based Incident Mapping',
    description:
      'Interactive Leaflet map picker and coordinate capture to pinpoint exact incident locations and street addresses.',
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    ),
  },
  {
    title: 'Evidence & Image Upload',
    description:
      'Attach supporting photographs and PDF documents to incident reports with authenticated, access-controlled file serving.',
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    ),
  },
  {
    title: 'AI-Based Incident Classification',
    description:
      'Automated classification across emergency categories with confidence scores and transparent analytical reasoning.',
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    ),
  },
  {
    title: 'Severity Assessment',
    description:
      'AI-evaluated priority assessment (Low to Critical) recorded alongside the reporter’s original severity selection.',
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z" />
    ),
  },
  {
    title: 'Safety Recommendations',
    description:
      'Actionable safety guidance and cautionary advisories generated immediately upon submitting an incident report.',
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    ),
  },
  {
    title: 'Incident History & Tracking',
    description:
      'Citizens can monitor submitted reports, inspect AI assessments, upload additional evidence, and view status timelines.',
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    ),
  },
  {
    title: 'Role-Based Access Control',
    description:
      'Dedicated workspaces and API authorization for Citizens, Responders, and Administrators.',
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    ),
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Register or Log In',
    description:
      'Create a Citizen or Responder account and verify sign-in securely with a single-use 6-digit email OTP.',
  },
  {
    step: '02',
    title: 'Submit an Emergency Report',
    description:
      'Open the reporting workflow to document an active hazard, accident, medical emergency, or disaster.',
  },
  {
    step: '03',
    title: 'Provide Details, Location & Evidence',
    description:
      'Specify incident title, category, severity, pin exact coordinates on the interactive map, and attach evidence files.',
  },
  {
    step: '04',
    title: 'AI Analyses the Incident',
    description:
      'The platform evaluates the report to generate category classification, severity assessment, and safety recommendations.',
  },
  {
    step: '05',
    title: 'Information Stored Securely',
    description:
      'Incident records, timestamps, audit history, and evidence metadata are persisted securely in MongoDB.',
  },
  {
    step: '06',
    title: 'Responders Review & Manage',
    description:
      'Authorized responders assign incidents, update status progression, and record resolution notes.',
  },
];

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const handleReportClick = () => {
    if (isAuthenticated) {
      navigate('/report-incident');
    } else {
      navigate('/login', { state: { from: { pathname: '/report-incident' } } });
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getDashboardPath = () => {
    if (!user) return '/register';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'responder') return '/responder';
    return '/my-reports';
  };

  return (
    <div id="top" className="relative w-full overflow-x-hidden bg-[var(--color-bg-base)] text-[var(--color-text-primary)]">
      {/* Subtle background grid texture */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(var(--color-text-primary) 1px, transparent 1px),
            linear-gradient(90deg, var(--color-text-primary) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      {/* ── HERO SECTION ───────────────────────────────────────────────────── */}
      <section className="relative border-b border-[var(--color-bg-border)]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 animate-fadeIn">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#641E2B]/30 bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-[#641E2B] shadow-xs">
              <span className="h-2 w-2 rounded-full bg-[#E6B84A]" />
              AI-Powered Emergency Response &amp; Disaster Management
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-[var(--color-text-primary)]">
              Smarter Emergency Response.{' '}
              <span className="text-[#641E2B]">Safer Communities.</span>
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[var(--color-text-secondary)] max-w-2xl">
              CrisisConnect AI is an intelligent emergency reporting and disaster management platform that helps communities report incidents, capture precise locations and receive AI-assisted incident assessments and safety guidance.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                id="hero-report-btn"
                onClick={handleReportClick}
                className="rounded-lg bg-[#A52A3A] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#891F2D] transition-all duration-200 shadow-lg cursor-pointer active:scale-[0.98]"
              >
                Report an Emergency
              </button>

              <button
                type="button"
                id="hero-explore-btn"
                onClick={() => scrollToSection('features')}
                className="rounded-lg border border-[#193B63]/35 bg-white px-6 py-3.5 text-sm font-semibold text-[#193B63] hover:bg-[#193B63]/8 hover:border-[#193B63] transition-all duration-200 cursor-pointer"
              >
                Explore Platform
              </button>
            </div>
          </div>

          {/* Right Panel: Structured System Overview */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--color-bg-border)] bg-white overflow-hidden shadow-xl">
              <div className="flex items-center justify-between border-b border-[var(--color-bg-border)] bg-[var(--color-header-tint)] px-6 sm:px-7 py-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#641E2B]">
                    Platform Capabilities
                  </p>
                  <h2 className="text-lg font-bold text-[var(--color-text-primary)] mt-0.5">
                    Unified Incident Coordination
                  </h2>
                </div>
                <div className="w-10 h-10 rounded-xl bg-white border border-[#641E2B]/25 flex items-center justify-center text-[#641E2B]">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
              </div>

              <div className="p-6 sm:p-7 space-y-3.5">
                <div className="rounded-xl border border-[var(--color-bg-border)] bg-[var(--color-bg-base)] p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#641E2B] mb-1">
                    1. Structured Citizen Intake
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                    Capture category, severity, coordinates on an interactive map, and supporting evidence files.
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--color-bg-border)] bg-[var(--color-bg-base)] p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#193B63] mb-1">
                    2. AI Assessment &amp; Safety Guidance
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                    Automated classification, severity evaluation, and immediate safety recommendations stored with the report.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E6B84A]/60 bg-[#E6B84A]/12 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#7A5000] mb-1">
                    3. Role-Based Responder &amp; Admin Review
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                    Authorized responders manage incident status timelines while administrators oversee platform operations.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── ABOUT SECTION ──────────────────────────────────────────────────── */}
      <section id="about" className="relative border-b border-[var(--color-bg-border)] bg-white/80">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="max-w-3xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#641E2B] mb-2">
              About CrisisConnect AI
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)]">
              Organizing Critical Information When Every Minute Matters
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-[var(--color-bg-border)] bg-white p-6 space-y-2.5 shadow-xs">
              <h3 className="text-base font-semibold text-[#641E2B]">
                What CrisisConnect AI Does
              </h3>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                CrisisConnect AI connects citizens, emergency responders, and system administrators on a single secure web platform for documenting, assessing, and tracking emergency incidents.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--color-bg-border)] bg-white p-6 space-y-2.5 shadow-xs">
              <h3 className="text-base font-semibold text-[#641E2B]">
                The Problem of Fragmented Reporting
              </h3>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                During emergencies, vital details often arrive across disconnected channels without exact coordinates, supporting photos, or consistent severity context—slowing down situational awareness.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--color-bg-border)] bg-white p-6 space-y-2.5 shadow-xs">
              <h3 className="text-base font-semibold text-[#641E2B]">
                Structured Assessment &amp; Clarity
              </h3>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                By combining standardized intake forms, interactive map coordinates, evidence attachments, and AI-assisted classification and safety guidance, reports remain organized from submission to resolution.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── KEY FEATURES SECTION ───────────────────────────────────────────── */}
      <section id="features" className="relative border-b border-[var(--color-bg-border)]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="max-w-3xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#641E2B] mb-2">
              Implemented Capabilities
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)]">
              Key Platform Features
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--color-text-secondary)]">
              Built end-to-end with role-based access control, interactive mapping, secure evidence storage, and AI-assisted incident analysis.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {KEY_FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-[var(--color-bg-border)] bg-white p-6 hover:border-[#193B63]/45 transition-all duration-200 flex flex-col gap-3 shadow-xs"
              >
                <div className="w-10 h-10 rounded-lg bg-[var(--color-bg-base)] border border-[var(--color-bg-border)] flex items-center justify-center text-[#641E2B]">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {feature.icon}
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS SECTION ───────────────────────────────────────────── */}
      <section id="how-it-works" className="relative border-b border-[var(--color-bg-border)] bg-white/80">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="max-w-3xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#641E2B] mb-2">
              Platform Workflow
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)]">
              How CrisisConnect AI Works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--color-text-secondary)]">
              A transparent, step-by-step workflow from authenticated reporting to responder review and status tracking.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[var(--color-bg-border)] bg-white p-6 flex flex-col gap-3 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-[#193B63]/10 border border-[#193B63]/25 text-[#193B63]">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CALL TO ACTION SECTION ─────────────────────────────────────────── */}
      <section className="relative border-b border-[var(--color-bg-border)]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="rounded-2xl border border-[#641E2B]/25 bg-white p-8 sm:p-12 text-center space-y-6 shadow-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#641E2B]">
              Join the Network
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)] max-w-3xl mx-auto">
              Be Prepared. Stay Connected. Help Build Safer Communities.
            </h2>
            <p className="text-sm sm:text-base text-[var(--color-text-secondary)] max-w-2xl mx-auto">
              Register as a Citizen to report and track emergencies or as a Responder to review and coordinate incident responses.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              {isAuthenticated ? (
                <Link
                  to={getDashboardPath()}
                  className="rounded-lg bg-[#A52A3A] px-7 py-3.5 text-sm font-bold text-white hover:bg-[#891F2D] transition-all shadow-md"
                >
                  Open My Workspace
                </Link>
              ) : (
                <Link
                  to="/register"
                  id="cta-get-started-btn"
                  className="rounded-lg bg-[#A52A3A] px-7 py-3.5 text-sm font-bold text-white hover:bg-[#891F2D] transition-all shadow-md"
                >
                  Get Started
                </Link>
              )}
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="rounded-lg border border-[#193B63]/35 bg-[var(--color-bg-base)] px-7 py-3.5 text-sm font-semibold text-[#193B63] hover:bg-[#193B63]/10 hover:border-[#193B63] transition-all"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────── */}
      <footer className="relative bg-white">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-[var(--color-bg-border)]">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#641E2B]/10 border border-[#641E2B]/30 flex items-center justify-center text-[#641E2B]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <span className="font-semibold text-base text-[var(--color-text-primary)]">
                  CrisisConnect <span className="text-[#641E2B] font-bold">AI</span>
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--color-text-secondary)] max-w-sm">
                AI-Powered Emergency Response &amp; Disaster Management Platform helping communities report incidents, map locations, and coordinate structured responses.
              </p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#641E2B]">
                Navigation
              </h3>
              <ul className="space-y-1.5 text-sm text-[#193B63]">
                <li>
                  <button type="button" onClick={() => scrollToSection('top')} className="hover:underline cursor-pointer">
                    Home
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('about')} className="hover:underline cursor-pointer">
                    About
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('features')} className="hover:underline cursor-pointer">
                    Features
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('how-it-works')} className="hover:underline cursor-pointer">
                    How It Works
                  </button>
                </li>
                <li>
                  <Link to="/contact" className="hover:underline">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#641E2B]">
                Platform Access
              </h3>
              <ul className="space-y-1.5 text-sm text-[#193B63]">
                {isAuthenticated ? (
                  <>
                    <li>
                      <Link to="/report-incident" className="hover:underline">
                        Report an Incident
                      </Link>
                    </li>
                    <li>
                      <Link to="/my-reports" className="hover:underline">
                        My Reports
                      </Link>
                    </li>
                    <li>
                      <Link to="/profile" className="hover:underline">
                        User Profile
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link to="/login" className="hover:underline">
                        Login
                      </Link>
                    </li>
                    <li>
                      <Link to="/register" className="hover:underline">
                        Register / Get Started
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--color-text-muted)]">
            <p>&copy; {new Date().getFullYear()} CrisisConnect AI. All rights reserved.</p>
            <p>Emergency Response &amp; Disaster Management Platform</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
