import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const formatCountdown = (seconds) => {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const getRoleHomePath = (role, requestedPath) => {
  if (requestedPath && requestedPath !== '/login' && requestedPath !== '/verify-otp' && requestedPath !== '/register') {
    if (requestedPath.startsWith('/admin') && role !== 'admin') return getRoleHomePath(role);
    if (requestedPath.startsWith('/responder') && role === 'citizen') return getRoleHomePath(role);
    return requestedPath;
  }
  if (role === 'admin') return '/admin';
  if (role === 'responder') return '/responder';
  return '/report-incident';
};

export default function OtpVerificationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyOtp, resendOtp, isAuthenticated, user } = useAuth();

  const initialState = location.state || {};
  const [otpSessionToken, setOtpSessionToken] = useState(initialState.otpSessionToken || '');
  const maskedEmail = initialState.maskedEmail || '';
  const fromPath = initialState.fromPath || '';

  const [otp, setOtp] = useState('');
  const [expiresIn, setExpiresIn] = useState(
    typeof initialState.otpExpiresIn === 'number' ? initialState.otpExpiresIn : 300
  );
  const [resendCooldown, setResendCooldown] = useState(
    typeof initialState.resendCooldown === 'number' ? initialState.resendCooldown : 60
  );
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState(
    initialState.initialMessage || (maskedEmail ? `A 6-digit verification code was sent to ${maskedEmail}.` : '')
  );

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getRoleHomePath(user.role, fromPath), { replace: true });
      return;
    }
    if (!otpSessionToken) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, user, otpSessionToken, fromPath, navigate]);

  useEffect(() => {
    if (!otpSessionToken) return undefined;
    const timer = setInterval(() => {
      setExpiresIn((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpSessionToken]);

  const handleOtpChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(digitsOnly);
    if (errorMessage) setErrorMessage('');
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (expiresIn <= 0) {
      setErrorMessage('This verification code has expired. Please request a new code.');
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setErrorMessage('Please enter the complete 6-digit verification code.');
      return;
    }

    setIsVerifying(true);
    try {
      const data = await verifyOtp({ otpSessionToken, otp });
      if (data.success && data.user) {
        setSuccessMessage('Verification successful. Redirecting…');
        navigate(getRoleHomePath(data.user.role, fromPath), { replace: true });
      }
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        error.message ||
        'Verification failed. Please check your code and try again.';
      setErrorMessage(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;
    setErrorMessage('');
    setSuccessMessage('');
    setIsResending(true);

    try {
      const data = await resendOtp({ otpSessionToken });
      if (data.otpSessionToken) {
        setOtpSessionToken(data.otpSessionToken);
      }
      setExpiresIn(typeof data.otpExpiresIn === 'number' ? data.otpExpiresIn : 300);
      setResendCooldown(typeof data.resendCooldown === 'number' ? data.resendCooldown : 60);
      setOtp('');
      setSuccessMessage(data.message || 'A new 6-digit verification code has been sent to your email.');
    } catch (error) {
      const retryAfter = error.response?.data?.retryAfter;
      if (typeof retryAfter === 'number') {
        setResendCooldown(retryAfter);
      }
      setErrorMessage(error.response?.data?.message || 'Could not resend verification code.');
    } finally {
      setIsResending(false);
    }
  };

  if (!otpSessionToken) return null;

  const isExpired = expiresIn <= 0;

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 4rem)',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2.5rem 1rem',
        background: 'var(--color-bg-base)',
      }}
    >
      <div style={{ position: 'relative', width: '100%', maxWidth: 440 }}>
        {/* Brand header */}
        <div style={{ marginBottom: '1.75rem', textAlign: 'center' }}>
          <div
            style={{
              margin: '0 auto 1rem',
              display: 'flex',
              height: 56,
              width: 56,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 16,
              border: '1px solid var(--color-brand)',
              background: 'var(--color-bg-elevated)',
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" style={{ color: 'var(--color-brand)' }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
            Email OTP Verification
          </h1>
          <p style={{ marginTop: 4, fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-brand)' }}>
            Two-Factor Sign-In Security
          </p>
        </div>

        {/* OTP Card */}
        <div
          style={{
            borderRadius: 16,
            border: '1px solid var(--color-bg-border)',
            background: 'var(--color-bg-elevated)',
            padding: '2rem',
            boxShadow: '0 12px 32px rgba(41, 37, 42, 0.08)',
          }}
        >
          <div style={{ marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>
              Enter verification code
            </h2>
            <p style={{ marginTop: 4, fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
              Enter the 6-digit code sent to{' '}
              <span style={{ fontWeight: 600, color: 'var(--color-brand)' }}>
                {maskedEmail || 'your registered email'}
              </span>
              .
            </p>
          </div>

          <div
            style={{
              marginBottom: '1.1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderRadius: 8,
              border: `1px solid ${isExpired ? 'var(--color-error)' : expiresIn <= 60 ? 'var(--color-warning)' : 'var(--color-bg-border)'}`,
              background: isExpired ? 'rgba(165,42,58,0.08)' : expiresIn <= 60 ? 'rgba(230,184,74,0.18)' : 'var(--color-bg-base)',
              padding: '0.6rem 0.9rem',
              fontSize: '0.78rem',
              fontWeight: 600,
              color: isExpired ? 'var(--color-error)' : expiresIn <= 60 ? 'var(--color-yellow-text)' : 'var(--color-text-secondary)',
            }}
          >
            <span>OTP Validity</span>
            <span style={{ fontFamily: 'monospace', fontSize: '0.88rem' }}>
              {isExpired ? 'Expired' : `Expires in ${formatCountdown(expiresIn)}`}
            </span>
          </div>

          {successMessage && (
            <div
              role="status"
              style={{
                marginBottom: '1rem',
                borderRadius: 8,
                border: '1px solid var(--color-success)',
                background: 'rgba(31,110,67,0.10)',
                padding: '0.75rem 0.9rem',
                fontSize: '0.85rem',
                color: '#1F6E43',
              }}
            >
              {successMessage}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              style={{
                marginBottom: '1rem',
                borderRadius: 8,
                border: '1px solid var(--color-error)',
                background: 'rgba(165,42,58,0.10)',
                padding: '0.75rem 0.9rem',
                fontSize: '0.85rem',
                color: 'var(--color-error-light)',
              }}
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleVerifySubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div>
              <label
                htmlFor="otp-input"
                style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}
              >
                6-Digit One-Time Password
              </label>
              <input
                id="otp-input"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={handleOtpChange}
                disabled={isVerifying}
                style={{
                  width: '100%',
                  borderRadius: 8,
                  border: '1px solid var(--color-bg-border)',
                  background: 'var(--color-bg-base)',
                  color: 'var(--color-text-primary)',
                  padding: '0.8rem 1rem',
                  textAlign: 'center',
                  fontFamily: 'monospace',
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  letterSpacing: '0.45em',
                  outline: 'none',
                }}
              />
            </div>

            <button
              id="verify-otp-btn"
              type="submit"
              disabled={isVerifying || isExpired || otp.length !== 6}
              style={{
                width: '100%',
                borderRadius: 8,
                border: 'none',
                padding: '0.75rem 1.5rem',
                fontSize: '0.9rem',
                fontWeight: 700,
                background: isVerifying ? 'var(--color-primary-light)' : 'var(--color-crimson)',
                color: '#FFFFFF',
                cursor: isVerifying || isExpired || otp.length !== 6 ? 'not-allowed' : 'pointer',
                opacity: isVerifying || isExpired || otp.length !== 6 ? 0.6 : 1,
              }}
            >
              {isVerifying ? 'Verifying Code…' : 'Verify OTP'}
            </button>
          </form>

          <div style={{ marginTop: '1.25rem', paddingTop: '1.1rem', borderTop: '1px solid var(--color-bg-border)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button
              id="resend-otp-btn"
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || isResending}
              style={{
                width: '100%',
                borderRadius: 8,
                border: '1px solid var(--color-navy)',
                background: 'var(--color-bg-surface)',
                color: 'var(--color-navy)',
                padding: '0.65rem 1rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: resendCooldown > 0 || isResending ? 'not-allowed' : 'pointer',
                opacity: resendCooldown > 0 || isResending ? 0.5 : 1,
              }}
            >
              {isResending
                ? 'Sending New Code…'
                : resendCooldown > 0
                ? `Resend OTP (${resendCooldown}s)`
                : 'Resend OTP'}
            </button>

            <Link
              to="/login"
              style={{ textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-navy)', textDecoration: 'none' }}
            >
              ← Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
