import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHomePage = location.pathname === '/';

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const handleSectionLink = (sectionId) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Role badge matching Option 1: Warm Yellow highlight with Charcoal bold text
  const getRoleBadgeStyle = (role) => {
    switch (role) {
      case 'admin':
        return { bg: '#E6B84A', border: 'rgba(255,255,255,0.25)', text: '#29252A', label: 'ADMIN' };
      case 'responder':
        return { bg: '#E6B84A', border: 'rgba(255,255,255,0.25)', text: '#29252A', label: 'RESPONDER' };
      default:
        return { bg: '#E6B84A', border: 'rgba(255,255,255,0.25)', text: '#29252A', label: 'CITIZEN' };
    }
  };

  const roleStyle = user ? getRoleBadgeStyle(user.role) : null;

  // Nav link style on Deep Maroon header
  const linkCls = (path) =>
    `px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 ${location.pathname === path
      ? 'bg-white/15 text-white border border-white/25 shadow-sm'
      : 'text-white/85 hover:text-white hover:bg-white/10 border border-transparent'
    }`;

  // Primary "Report" emergency link style (Crimson Red pill on Deep Maroon bar)
  const primaryLinkCls = (path) =>
    `px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 ${location.pathname === path
      ? 'bg-[#A52A3A] text-white border border-white/25 shadow-sm font-bold'
      : 'bg-[#A52A3A]/85 text-white hover:bg-[#A52A3A] border border-white/15'
    }`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#4E1621] bg-[#641E2B] text-white shadow-sm">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center justify-between">

        {/* Brand Logo */}
        <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center text-white font-bold transition-all duration-200 group-hover:bg-white/20">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <span className="font-semibold tracking-wide text-sm sm:text-base text-white">
            CrisisConnect <span className="font-bold text-white">AI</span>
          </span>
        </Link>

        {/* Navigation */}
        {isAuthenticated && user ? (
          <nav className="flex items-center gap-1.5 sm:gap-2">
            {/* ── Citizen-level links ── */}
            <Link to="/report-incident" className={primaryLinkCls('/report-incident')}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>Report</span>
            </Link>

            <Link to="/my-reports" className={linkCls('/my-reports')}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>My Reports</span>
            </Link>

            {/* ── Responder-only link ── */}
            {(user.role === 'responder' || user.role === 'admin') && (
              <Link to="/responder" className={linkCls('/responder')}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <span className="hidden sm:inline">Responder</span>
                <span className="sm:hidden">📋</span>
              </Link>
            )}

            {/* ── Admin-only link ── */}
            {user.role === 'admin' && (
              <Link to="/admin" className={linkCls('/admin')}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span className="hidden sm:inline">Admin</span>
                <span className="sm:hidden">🛡️</span>
              </Link>
            )}

            {/* Contact Us */}
            <Link to="/contact" className={linkCls('/contact')}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span className="hidden lg:inline">Contact Us</span>
              <span className="hidden sm:inline lg:hidden">Contact</span>
            </Link>

            {/* Role badge */}
            <div
              className="hidden md:flex items-center px-2.5 py-1 rounded-md text-xs font-extrabold tracking-wider border"
              style={{ backgroundColor: roleStyle.bg, borderColor: roleStyle.border, color: roleStyle.text }}
            >
              {roleStyle.label}
            </div>

            {/* User profile */}
            <Link
              to="/profile"
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 border ${location.pathname === '/profile'
                ? 'bg-white/15 text-white border-white/35'
                : 'text-white/95 hover:text-white bg-white/10 hover:bg-white/15 border-white/20'
                }`}
              title="View User Profile"
            >
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span className="truncate max-w-[100px] sm:max-w-[140px] hover:underline underline-offset-2">
                {user.name}
              </span>
            </Link>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-[#A52A3A] border border-transparent hover:border-white/20 transition-all duration-200 flex items-center gap-1.5 cursor-pointer"
              title="Log out of CrisisConnect"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="hidden sm:inline">Logout</span>
            </button>
          </nav>
        ) : isHomePage ? (
          <>
            {/* Home Page Public Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1.5">
              <Link to="/" className={linkCls('/')}>
                Home
              </Link>
              <button
                type="button"
                onClick={() => handleSectionLink('about')}
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink('features')}
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink('how-it-works')}
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
              >
                How It Works
              </button>
              <Link to="/contact" className={linkCls('/contact')}>
                Contact Us
              </Link>

              <div className="h-5 w-px bg-white/20 mx-1.5" />

              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 text-white/90 hover:text-white hover:bg-white/10"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-lg text-sm font-bold bg-[#A52A3A] text-white hover:bg-[#891F2D] border border-white/20 transition-all duration-200 shadow-sm"
              >
                Get Started
              </Link>
            </nav>

            {/* Home Page Public Mobile Controls */}
            <div className="flex md:hidden items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white/90 hover:bg-white/10"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#A52A3A] text-white border border-white/20"
              >
                Get Started
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="p-2 rounded-lg border border-white/25 text-white hover:bg-white/10 cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mobileMenuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
                </svg>
              </button>
            </div>
          </>
        ) : (
          /* Unauthenticated Navbar on /login, /register, /verify-otp, /forgot-password, /contact */
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to="/contact"
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 ${location.pathname === '/contact'
                ? 'text-white bg-white/15 border border-white/25'
                : 'text-white/90 hover:text-white hover:bg-white/10'
                }`}
            >
              Contact Us
            </Link>
            <Link
              to="/login"
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 ${location.pathname === '/login'
                ? 'text-white bg-white/15 border border-white/25'
                : 'text-white/90 hover:text-white hover:bg-white/10'
                }`}
            >
              Login
            </Link>
            <Link
              to="/register"
              className="px-3.5 py-1.5 rounded-lg text-sm font-bold bg-[#A52A3A] text-white hover:bg-[#891F2D] border border-white/20 transition-all duration-200 shadow-sm"
            >
              Register
            </Link>
          </nav>
        )}
      </div>

      {/* Home Page Public Mobile Dropdown */}
      {!isAuthenticated && isHomePage && mobileMenuOpen && (
        <div className="md:hidden border-t border-white/15 bg-[#641E2B] px-4 py-3 flex flex-col gap-1.5">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-semibold text-white hover:bg-white/10"
          >
            Home
          </Link>
          <button
            type="button"
            onClick={() => handleSectionLink('about')}
            className="text-left px-3 py-2 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('features')}
            className="text-left px-3 py-2 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('how-it-works')}
            className="text-left px-3 py-2 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            How It Works
          </button>
          <Link
            to="/contact"
            onClick={() => setMobileMenuOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-white/10"
          >
            Contact Us
          </Link>
        </div>
      )}
    </header>
  );
}
