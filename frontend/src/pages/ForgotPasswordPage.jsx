import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  forgotPassword,
  verifyResetOtp,
  resendResetOtp,
  resetPassword,
} from '../services/authService.js';

const formatCountdown = (seconds) => {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function ForgotPasswordPage() {
  const [step, setStep] = useState('email'); // 'email' | 'otp' | 'reset' | 'done'

  const [email, setEmail] = useState('');
  const [resetSessionToken, setResetSessionToken] = useState('');
  const [passwordResetToken, setPasswordResetToken] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');

  const [otp, setOtp] = useState('');
  const [expiresIn, setExpiresIn] = useState(300);
  const [resendCooldown, setResendCooldown] = useState(60);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (step !== 'otp' || !resetSessionToken) return undefined;
    const timer = setInterval(() => {
      setExpiresIn((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, resetSessionToken]);

  // Step 1: Request 6-digit password reset OTP
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your registered email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      const data = await forgotPassword({ email: trimmedEmail });
      setResetSessionToken(data.resetSessionToken || '');
      setMaskedEmail(data.maskedEmail || trimmedEmail);
      setExpiresIn(typeof data.otpExpiresIn === 'number' ? data.otpExpiresIn : 300);
      setResendCooldown(typeof data.resendCooldown === 'number' ? data.resendCooldown : 60);
      setOtp('');
      setSuccessMessage(data.message || 'A 6-digit password reset code has been sent to your email.');
      setStep('otp');
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || error.message || 'Unable to send password reset code.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify 6-digit OTP
  const handleVerifyOtp = async (e) => {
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

    setIsLoading(true);
    try {
      const data = await verifyResetOtp({ resetSessionToken, otp });
      setPasswordResetToken(data.passwordResetToken || '');
      setSuccessMessage(data.message || 'OTP verified. Please set your new password.');
      setStep('reset');
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || error.message || 'Verification failed. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2b: Resend password reset OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isResending) return;
    setErrorMessage('');
    setSuccessMessage('');
    setIsResending(true);

    try {
      const data = await resendResetOtp({ resetSessionToken });
      if (data.resetSessionToken) {
        setResetSessionToken(data.resetSessionToken);
      }
      setExpiresIn(typeof data.otpExpiresIn === 'number' ? data.otpExpiresIn : 300);
      setResendCooldown(typeof data.resendCooldown === 'number' ? data.resendCooldown : 60);
      setOtp('');
      setSuccessMessage(data.message || 'A new password reset code has been sent to your email.');
    } catch (error) {
      const retryAfter = error.response?.data?.retryAfter;
      if (typeof retryAfter === 'number') {
        setResendCooldown(retryAfter);
      }
      setErrorMessage(error.response?.data?.message || 'Unable to resend password reset code.');
    } finally {
      setIsResending(false);
    }
  };

  // Step 3: Set new password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!newPassword) {
      setErrorMessage('New password is required.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (!confirmPassword) {
      setErrorMessage('Please confirm your new password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const data = await resetPassword({
        passwordResetToken,
        newPassword,
        confirmPassword,
      });
      setSuccessMessage(
        data.message || 'Your password has been reset successfully. Please sign in with your new password.'
      );
      setNewPassword('');
      setConfirmPassword('');
      setPasswordResetToken('');
      setResetSessionToken('');
      setStep('done');
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || error.message || 'Unable to reset password. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const isExpired = expiresIn <= 0;

  const inputStyle = {
    width: '100%',
    borderRadius: 8,
    border: '1px solid var(--color-bg-border)',
    background: 'var(--color-bg-base)',
    color: 'var(--color-text-primary)',
    padding: '0.75rem 1rem',
    fontSize: '0.88rem',
    outline: 'none',
  };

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
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>

          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
            Reset Password
          </h1>
          <p style={{ marginTop: 4, fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-brand)' }}>
            CrisisConnect AI Account Recovery
          </p>
        </div>

        {/* Main Card */}
        <div
          style={{
            borderRadius: 16,
            border: '1px solid var(--color-bg-border)',
            background: 'var(--color-bg-elevated)',
            padding: '2rem',
            boxShadow: '0 12px 32px rgba(41, 37, 42, 0.08)',
          }}
        >
          {/* Step header */}
          <div style={{ marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>
              {step === 'email' && 'Forgot your password?'}
              {step === 'otp' && 'Verify reset code'}
              {step === 'reset' && 'Create a new password'}
              {step === 'done' && 'Password updated'}
            </h2>
            <p style={{ marginTop: 4, fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
              {step === 'email' && 'Enter your registered email address to receive a 6-digit password reset code.'}
              {step === 'otp' && (
                <>
                  Enter the 6-digit code sent to{' '}
                  <span style={{ fontWeight: 600, color: 'var(--color-brand)' }}>{maskedEmail}</span>.
                </>
              )}
              {step === 'reset' && 'Enter and confirm your new password (minimum 8 characters).'}
              {step === 'done' && 'All previous sessions have been invalidated for your security.'}
            </p>
          </div>

          {/* Success banner */}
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

          {/* Error banner */}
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

          {/* STEP 1: EMAIL */}
          {step === 'email' && (
            <form onSubmit={handleEmailSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div>
                <label
                  htmlFor="forgot-email"
                  style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}
                >
                  Registered Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  disabled={isLoading}
                  style={inputStyle}
                />
              </div>

              <button
                id="send-reset-otp-btn"
                type="submit"
                disabled={isLoading}
                style={{
                  width: '100%',
                  borderRadius: 8,
                  border: 'none',
                  padding: '0.75rem 1.5rem',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  background: isLoading ? 'var(--color-primary-light)' : 'var(--color-crimson)',
                  color: '#FFFFFF',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  opacity: isLoading ? 0.6 : 1,
                }}
              >
                {isLoading ? 'Sending Reset Code…' : 'Send Reset OTP'}
              </button>
            </form>
          )}

          {/* STEP 2: VERIFY OTP */}
          {step === 'otp' && (
            <>
              <div
                style={{
                  marginBottom: '1rem',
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

              <form onSubmit={handleVerifyOtp} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <div>
                  <label
                    htmlFor="reset-otp-input"
                    style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}
                  >
                    6-Digit Reset OTP
                  </label>
                  <input
                    id="reset-otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={6}
                    placeholder="000000"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                      if (errorMessage) setErrorMessage('');
                    }}
                    disabled={isLoading}
                    style={{
                      ...inputStyle,
                      textAlign: 'center',
                      fontFamily: 'monospace',
                      fontSize: '1.5rem',
                      fontWeight: 700,
                      letterSpacing: '0.45em',
                    }}
                  />
                </div>

                <button
                  id="verify-reset-otp-btn"
                  type="submit"
                  disabled={isLoading || isExpired || otp.length !== 6}
                  style={{
                    width: '100%',
                    borderRadius: 8,
                    border: 'none',
                    padding: '0.75rem 1.5rem',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    background: isLoading ? 'var(--color-primary-light)' : 'var(--color-crimson)',
                    color: '#FFFFFF',
                    cursor: isLoading || isExpired || otp.length !== 6 ? 'not-allowed' : 'pointer',
                    opacity: isLoading || isExpired || otp.length !== 6 ? 0.6 : 1,
                  }}
                >
                  {isLoading ? 'Verifying Code…' : 'Verify OTP'}
                </button>
              </form>

              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <button
                  id="resend-reset-otp-btn"
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || isResending}
                  style={{
                    width: '100%',
                    borderRadius: 8,
                    border: '1px solid var(--color-navy)',
                    background: 'var(--color-bg-surface)',
                    color: 'var(--color-navy)',
                    padding: '0.6rem 1rem',
                    fontSize: '0.84rem',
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
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setErrorMessage('');
                    setSuccessMessage('');
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-text-muted)',
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  Use a different email address
                </button>
              </div>
            </>
          )}

          {/* STEP 3: NEW PASSWORD */}
          {step === 'reset' && (
            <form onSubmit={handleResetPassword} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div>
                <label
                  htmlFor="reset-new-password"
                  style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}
                >
                  New Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="reset-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoFocus
                    placeholder="Minimum 8 characters"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    disabled={isLoading}
                    style={{ ...inputStyle, paddingRight: '2.75rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--color-text-muted)',
                      cursor: 'pointer',
                      fontSize: '0.75rem',
                    }}
                  >
                    {showNewPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}
                >
                  Confirm Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="reset-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    disabled={isLoading}
                    style={{ ...inputStyle, paddingRight: '2.75rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--color-text-muted)',
                      cursor: 'pointer',
                      fontSize: '0.75rem',
                    }}
                  >
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                id="reset-password-submit-btn"
                type="submit"
                disabled={isLoading}
                style={{
                  width: '100%',
                  borderRadius: 8,
                  border: 'none',
                  padding: '0.75rem 1.5rem',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  background: isLoading ? 'var(--color-primary-light)' : 'var(--color-crimson)',
                  color: '#FFFFFF',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  opacity: isLoading ? 0.6 : 1,
                }}
              >
                {isLoading ? 'Updating Password…' : 'Reset Password'}
              </button>
            </form>
          )}

          {/* STEP 4: DONE */}
          {step === 'done' && (
            <Link
              to="/login"
              id="back-to-login-btn"
              style={{
                display: 'flex',
                width: '100%',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 8,
                padding: '0.75rem 1.5rem',
                fontSize: '0.9rem',
                fontWeight: 700,
                background: 'var(--color-crimson)',
                color: '#FFFFFF',
                textDecoration: 'none',
              }}
            >
              Sign In with New Password
            </Link>
          )}

          {/* Footer Back to Login link */}
          {step !== 'done' && (
            <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--color-bg-border)', textAlign: 'center' }}>
              <Link
                to="/login"
                style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-navy)', textDecoration: 'none' }}
              >
                ← Back to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
