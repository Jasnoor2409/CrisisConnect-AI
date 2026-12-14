/**
 * App.jsx — CrisisConnect AI
 *
 * Root application component. Defines all routes with role-based access control.
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Navbar from './components/Navbar.jsx';

// ── Page imports ──────────────────────────────────────────────────────────────
import HomePage from './pages/HomePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import OtpVerificationPage from './pages/OtpVerificationPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ReportIncidentPage from './pages/ReportIncidentPage.jsx';
import MyReportsPage from './pages/MyReportsPage.jsx';
import ResponderDashboard from './pages/ResponderDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import ManageUsersPage from './pages/ManageUsersPage.jsx';
import ManageIncidentsPage from './pages/ManageIncidentsPage.jsx';
import ContactUsPage from './pages/ContactUsPage.jsx';

// ── Role-based Route Guard ────────────────────────────────────────────────────
function RoleRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  const allowed = Array.isArray(roles) ? roles : [roles];
  if (!allowed.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'responder') return <Navigate to="/responder" replace />;
    return <Navigate to="/report-incident" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen w-full bg-[var(--color-bg-base)] text-[var(--color-text-primary)] flex flex-col font-sans">
          <Navbar />
          <div className="flex-1">
            <Routes>
              {/* ── Public Home Landing Page ── */}
              <Route path="/" element={<HomePage />} />

              {/* ── Public Contact Us Page ── */}
              <Route path="/contact" element={<ContactUsPage />} />

              {/* ── Feature 1: Public Registration ── */}
              <Route path="/register" element={<RegisterPage />} />

              {/* ── Feature 2: Public Login + Email OTP Verification ── */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/verify-otp" element={<OtpVerificationPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* ── Feature 4: Protected User Profile & Session ── */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* ── Feature 5 & 6: Incident Reporting + Map Location ── */}
              <Route
                path="/report-incident"
                element={
                  <ProtectedRoute>
                    <ReportIncidentPage />
                  </ProtectedRoute>
                }
              />

              {/* ── Feature 7 & 8: Citizen Incident History + AI Classification ── */}
              <Route
                path="/my-reports"
                element={
                  <ProtectedRoute>
                    <MyReportsPage />
                  </ProtectedRoute>
                }
              />

              {/* ── Feature 11–14 & 17: Responder Dashboard ── */}
              <Route
                path="/responder"
                element={
                  <RoleRoute roles={['responder', 'admin']}>
                    <ResponderDashboard />
                  </RoleRoute>
                }
              />

              {/* ── Feature 16: Admin Dashboard & Manage Users ── */}
              <Route
                path="/admin"
                element={
                  <RoleRoute roles={['admin']}>
                    <AdminDashboard />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <RoleRoute roles={['admin']}>
                    <ManageUsersPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/incidents"
                element={
                  <RoleRoute roles={['admin']}>
                    <ManageIncidentsPage />
                  </RoleRoute>
                }
              />

              {/* ── 404 → Home Page ── */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
