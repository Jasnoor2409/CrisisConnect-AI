import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfilePage() {
  const { user } = useAuth();

  // CHO Syllabus Demonstration: DOM APIs & Direct DOM Manipulation
  useEffect(() => {
    // 1. getElementById() + direct DOM manipulation
    const statusElem = document.getElementById('cho-session-status');
    if (statusElem) {
      statusElem.textContent = 'Active Authenticated Session';
      statusElem.setAttribute('data-session-verified', 'true');
    }

    // 2. querySelector() + direct DOM manipulation
    const headerTitle = document.querySelector('.cho-profile-title');
    if (headerTitle) {
      headerTitle.style.letterSpacing = '0.02em';
    }

    // 3. querySelectorAll() + direct DOM manipulation
    const badges = document.querySelectorAll('.cho-syllabus-badge');
    badges.forEach((badge) => {
      badge.classList.add('border-[#193B63]/40');
    });
  }, []);

  if (!user) return null;

  // CHO Syllabus Demonstration: for...in loop iterating object properties
  const userProfileAttributes = [];
  const userObj = { name: user.name, email: user.email, role: user.role };
  for (const key in userObj) {
    if (Object.prototype.hasOwnProperty.call(userObj, key)) {
      userProfileAttributes.push({ field: key, val: userObj[key] });
    }
  }

  // Format account creation date
  const formattedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    : 'N/A';

  // Role badge helper
  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return {
          bg: 'rgba(100, 30, 43, 0.10)',
          border: 'rgba(100, 30, 43, 0.35)',
          text: '#641E2B',
          label: 'Admin (System Administrator)',
        };
      case 'responder':
        return {
          bg: 'rgba(25, 59, 99, 0.10)',
          border: 'rgba(25, 59, 99, 0.35)',
          text: '#193B63',
          label: 'Emergency Responder',
        };
      default:
        return {
          bg: 'rgba(230, 184, 74, 0.18)',
          border: 'rgba(230, 184, 74, 0.60)',
          text: '#6E4700',
          label: 'Citizen User',
        };
    }
  };

  const roleInfo = getRoleBadge(user.role);

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 flex flex-col gap-6">
      {/* Page Header (No duplicate logout button) */}
      <div className="border-b border-[var(--color-bg-border)] pb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="cho-profile-title text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)]">
            User Profile
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">
            Authenticated session details and role authorization status
          </p>
        </div>

        {/* DOM API Target Badge */}
        <div className="flex items-center gap-2">
          <span
            id="cho-session-status"
            className="cho-syllabus-badge text-xs font-semibold px-3 py-1 rounded-full bg-[#193B63]/10 text-[#193B63] border border-[#193B63]/30"
          >
            Session Active
          </span>
        </div>
      </div>

      {/* User Information Card */}
      <section className="bg-[var(--color-bg-surface)] border border-[var(--color-bg-border)] rounded-xl p-6 shadow-lg w-full">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-[var(--color-bg-border)]">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#641E2B]/10 border border-[#641E2B]/30 flex items-center justify-center text-xl font-bold text-[#641E2B] flex-shrink-0">
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">{user.name}</h2>
              <div
                className="cho-syllabus-badge inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border mt-1"
                style={{
                  backgroundColor: roleInfo.bg,
                  borderColor: roleInfo.border,
                  color: roleInfo.text,
                }}
              >
                {roleInfo.label}
              </div>
            </div>
          </div>
        </div>

        {/* Profile Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider font-semibold text-[var(--color-text-muted)]">
              Full Name
            </span>
            <p className="text-base font-medium text-[var(--color-text-primary)]">{user.name}</p>
          </div>

          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider font-semibold text-[var(--color-text-muted)]">
              Email Address
            </span>
            <p className="text-base font-medium text-[var(--color-text-primary)]">{user.email}</p>
          </div>

          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider font-semibold text-[var(--color-text-muted)]">
              Assigned System Role
            </span>
            <p className="text-base font-medium capitalize text-[var(--color-text-primary)]">
              {user.role}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider font-semibold text-[var(--color-text-muted)]">
              Account Created
            </span>
            <p className="text-base font-medium text-[var(--color-text-primary)]">{formattedDate}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
