import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import validator from 'validator';
import User from '../models/User.js';
import {
  sendWelcomeEmail,
  sendLoginOtpEmail,
  sendPasswordResetOtpEmail,
} from '../services/emailService.js';

// ── Allowed roles for public self-registration ────────────────────────────────
const PUBLIC_ROLES = ['citizen', 'responder'];

// ── OTP Security Constants ────────────────────────────────────────────────────
const OTP_EXPIRY_MINUTES = 5;
const OTP_EXPIRY_MS = OTP_EXPIRY_MINUTES * 60 * 1000;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_RESEND_COOLDOWN_MS = OTP_RESEND_COOLDOWN_SECONDS * 1000;
const MAX_OTP_ATTEMPTS = 5;

const generateOtpCode = () => crypto.randomInt(100000, 1000000).toString();

const hashOtp = (userId, otp, scope = 'login') =>
  crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(`${userId}:${scope}:${otp}`)
    .digest('hex');

const verifyOtpHash = (userId, otp, storedHash, scope = 'login') => {
  if (!storedHash) return false;
  const candidate = hashOtp(userId, otp, scope);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

const maskEmail = (email) => {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  const visible = local.length <= 2 ? local[0] || '*' : `${local.slice(0, 2)}***`;
  return `${visible}@${domain}`;
};

const formatSafeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status || 'active',
  createdAt: user.createdAt,
});

const clearUserOtpFields = (user) => {
  user.loginOtpHash = null;
  user.loginOtpExpiresAt = null;
  user.loginOtpAttempts = 0;
  user.loginOtpLastSentAt = null;
};

const clearUserResetOtpFields = (user) => {
  user.resetOtpHash = null;
  user.resetOtpExpiresAt = null;
  user.resetOtpAttempts = 0;
  user.resetOtpLastSentAt = null;
};

const hashResetTokenId = (jti) =>
  crypto.createHmac('sha256', process.env.JWT_SECRET).update(`reset_jti:${jti}`).digest('hex');

const decodeScopedToken = (token, expectedPurpose, idField) => {
  if (!token || typeof token !== 'string') {
    return null;
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.purpose !== expectedPurpose || !decoded[idField]) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
};

const decodeOtpSessionToken = (otpSessionToken) =>
  decodeScopedToken(otpSessionToken, 'login_otp', 'otpUserId');

// POST /api/auth/register
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, role } = req.body;

    // ── 1. Required field checks ────────────────────────────────────────────
    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required',
        errors: { general: 'Please fill in all required fields' },
      });
    }

    // ── 2. Name length ──────────────────────────────────────────────────────
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      return res.status(400).json({
        success: false,
        message: 'Invalid name',
        errors: { name: 'Name must be between 2 and 60 characters' },
      });
    }

    // ── 3. Email format ─────────────────────────────────────────────────────
    const normalizedEmail = email.trim().toLowerCase();
    if (!validator.isEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address',
        errors: { email: 'Please enter a valid email address' },
      });
    }

    // ── 4. Password strength ────────────────────────────────────────────────
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password too short',
        errors: { password: 'Password must be at least 8 characters' },
      });
    }

    // ── 5. Password confirmation ────────────────────────────────────────────
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match',
        errors: { confirmPassword: 'Passwords do not match' },
      });
    }

    // ── 6. Role validation (if provided) ────────────────────────────────────
    let assignedRole = 'citizen'; // secure default
    if (role) {
      if (!PUBLIC_ROLES.includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role',
          errors: {
            role: 'Role must be either "citizen" or "responder"',
          },
        });
      }
      assignedRole = role;
    }

    // ── 7. Duplicate email check ────────────────────────────────────────────
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered',
        errors: {
          email: 'An account with this email already exists',
        },
      });
    }

    // ── 8. Create user (password hashing is handled by the model pre-save hook)
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password,
      role: assignedRole,
    });

    // ── 9. Send Welcome Email ───────────────────────────────────────────────
    let welcomeEmailSent = false;
    try {
      await sendWelcomeEmail({
        name: user.name,
        email: user.email,
        role: user.role,
      });
      welcomeEmailSent = true;
    } catch (emailError) {
      console.error('Welcome email delivery failed:', emailError.message);
    }

    // ── 10. Return safe user data — NEVER include password or hash ──────────
    return res.status(201).json({
      success: true,
      message: welcomeEmailSent
        ? 'Registration successful. A welcome email has been sent to your address.'
        : 'Registration successful.',
      welcomeEmailSent,
      user: formatSafeUser(user),
    });
  } catch (error) {
    // ── 11. Mongoose duplicate key error (race-condition safety net) ─────────
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered',
        errors: { email: 'An account with this email already exists' },
      });
    }

    // ── 12. Mongoose validation errors ──────────────────────────────────────
    if (error.name === 'ValidationError') {
      const errors = {};
      Object.keys(error.errors).forEach((field) => {
        errors[field] = error.errors[field].message;
      });
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    // ── 13. Unexpected server error ──────────────────────────────────────────
    console.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

// POST /api/auth/login — Step 1 & 2: Validate credentials and send 6-digit OTP
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // ── 1. Required field presence check ───────────────────────────────────
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
        errors: { general: 'Please enter your email and password' },
      });
    }

    // ── 2. Email format check ───────────────────────────────────────────────
    const normalizedEmail = email.trim().toLowerCase();
    if (!validator.isEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format',
        errors: { email: 'Please enter a valid email address' },
      });
    }

    // ── 3. Find user — explicitly select password & OTP fields ──────────────
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password +loginOtpHash +loginOtpExpiresAt +loginOtpAttempts +loginOtpLastSentAt'
    );

    // ── 4. Verify credentials ───────────────────────────────────────────────
    const INVALID_CREDENTIALS_MSG = 'Invalid email or password';

    if (!user) {
      return res.status(401).json({
        success: false,
        message: INVALID_CREDENTIALS_MSG,
        errors: { general: INVALID_CREDENTIALS_MSG },
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: INVALID_CREDENTIALS_MSG,
        errors: { general: INVALID_CREDENTIALS_MSG },
      });
    }

    // ── 5. Account status check ─────────────────────────────────────────────
    if (user.status === 'inactive') {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently inactive. Please contact an administrator.',
        errors: { general: 'Your account is currently inactive. Please contact an administrator.' },
      });
    }

    // ── 6. Enforce resend cooldown if an active OTP was just sent ───────────
    if (user.loginOtpLastSentAt) {
      const elapsedMs = Date.now() - user.loginOtpLastSentAt.getTime();
      if (elapsedMs < OTP_RESEND_COOLDOWN_MS && user.loginOtpHash && user.loginOtpExpiresAt > new Date()) {
        const retryAfter = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
        const otpSessionToken = jwt.sign(
          { otpUserId: user._id.toString(), purpose: 'login_otp' },
          process.env.JWT_SECRET,
          { expiresIn: '10m' }
        );
        const remainingExpiresIn = Math.max(
          1,
          Math.ceil((user.loginOtpExpiresAt.getTime() - Date.now()) / 1000)
        );
        return res.status(200).json({
          success: true,
          requiresOtp: true,
          message: `A verification code was recently sent to ${maskEmail(user.email)}.`,
          otpSessionToken,
          maskedEmail: maskEmail(user.email),
          otpExpiresIn: remainingExpiresIn,
          resendCooldown: retryAfter,
        });
      }
    }

    // ── 7. Generate, hash, and persist 6-digit OTP (NO JWT issued yet) ──────
    const otp = generateOtpCode();
    user.loginOtpHash = hashOtp(user._id.toString(), otp);
    user.loginOtpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.loginOtpAttempts = 0;
    user.loginOtpLastSentAt = new Date();
    await user.save();

    // ── 8. Email OTP to user's registered email ─────────────────────────────
    try {
      await sendLoginOtpEmail({
        name: user.name,
        email: user.email,
        otp,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });
    } catch (emailError) {
      clearUserOtpFields(user);
      await user.save();
      console.error('Login OTP email delivery failed:', emailError);
      return res.status(500).json({
        success: false,
        message: 'Unable to send OTP verification email. Please verify email settings and try again.',
        errors: { general: 'Unable to send OTP verification email. Please try again later.' },
      });
    }

    // ── 9. Issue single-purpose pre-auth OTP session token (NOT an auth JWT) ─
    const otpSessionToken = jwt.sign(
      { otpUserId: user._id.toString(), purpose: 'login_otp' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.status(200).json({
      success: true,
      requiresOtp: true,
      message: `A 6-digit verification code has been sent to ${maskEmail(user.email)}.`,
      otpSessionToken,
      maskedEmail: maskEmail(user.email),
      otpExpiresIn: OTP_EXPIRY_MINUTES * 60,
      resendCooldown: OTP_RESEND_COOLDOWN_SECONDS,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

// POST /api/auth/verify-otp — Step 4: Verify OTP and issue final JWT
export const verifyLoginOtp = async (req, res) => {
  try {
    const { otpSessionToken, otp } = req.body;

    const decoded = decodeOtpSessionToken(otpSessionToken);
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Verification session expired or invalid. Please sign in again.',
      });
    }

    const cleanOtp = typeof otp === 'string' ? otp.trim() : String(otp ?? '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 6-digit numeric verification code.',
      });
    }

    const user = await User.findById(decoded.otpUserId).select(
      '+loginOtpHash +loginOtpExpiresAt +loginOtpAttempts +loginOtpLastSentAt'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found. Please sign in again.',
      });
    }

    if (user.status === 'inactive') {
      clearUserOtpFields(user);
      await user.save();
      return res.status(403).json({
        success: false,
        message: 'Your account is currently inactive. Please contact an administrator.',
      });
    }

    if (!user.loginOtpHash || !user.loginOtpExpiresAt) {
      return res.status(400).json({
        success: false,
        message: 'No active verification code found. Please request a new code or sign in again.',
      });
    }

    if (Date.now() > user.loginOtpExpiresAt.getTime()) {
      clearUserOtpFields(user);
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    if (user.loginOtpAttempts >= MAX_OTP_ATTEMPTS) {
      clearUserOtpFields(user);
      await user.save();
      return res.status(429).json({
        success: false,
        message: 'Maximum incorrect verification attempts exceeded. Please request a new code.',
      });
    }

    const isOtpValid = verifyOtpHash(user._id.toString(), cleanOtp, user.loginOtpHash);
    if (!isOtpValid) {
      user.loginOtpAttempts += 1;
      const attemptsRemaining = MAX_OTP_ATTEMPTS - user.loginOtpAttempts;
      if (attemptsRemaining <= 0) {
        clearUserOtpFields(user);
        await user.save();
        return res.status(429).json({
          success: false,
          message: 'Maximum incorrect verification attempts exceeded. Please request a new code.',
        });
      }
      await user.save();
      return res.status(400).json({
        success: false,
        message: `Invalid verification code. ${attemptsRemaining} attempt(s) remaining.`,
      });
    }

    // ── OTP verified: enforce single-use by clearing OTP state immediately ──
    clearUserOtpFields(user);
    await user.save();

    // ── Sign final JWT token ONLY after successful OTP verification ─────────
    const token = jwt.sign(
      { id: user._id, role: user.role, tokenVersion: user.tokenVersion ?? 0 },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: formatSafeUser(user),
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error verifying OTP. Please try again.',
    });
  }
};

// POST /api/auth/resend-otp — Re-issue a new 6-digit OTP with cooldown
export const resendLoginOtp = async (req, res) => {
  try {
    const { otpSessionToken } = req.body;

    const decoded = decodeOtpSessionToken(otpSessionToken);
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Verification session expired or invalid. Please sign in again.',
      });
    }

    const user = await User.findById(decoded.otpUserId).select(
      '+loginOtpHash +loginOtpExpiresAt +loginOtpAttempts +loginOtpLastSentAt'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found. Please sign in again.',
      });
    }

    if (user.status === 'inactive') {
      clearUserOtpFields(user);
      await user.save();
      return res.status(403).json({
        success: false,
        message: 'Your account is currently inactive. Please contact an administrator.',
      });
    }

    if (user.loginOtpLastSentAt) {
      const elapsedMs = Date.now() - user.loginOtpLastSentAt.getTime();
      if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
        const retryAfter = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          retryAfter,
          message: `Please wait ${retryAfter}s before requesting a new verification code.`,
        });
      }
    }

    const otp = generateOtpCode();
    user.loginOtpHash = hashOtp(user._id.toString(), otp);
    user.loginOtpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.loginOtpAttempts = 0;
    user.loginOtpLastSentAt = new Date();
    await user.save();

    try {
      await sendLoginOtpEmail({
        name: user.name,
        email: user.email,
        otp,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });
    } catch (emailError) {
      clearUserOtpFields(user);
      await user.save();
      console.error('Resend OTP email delivery failed:', emailError);
      return res.status(500).json({
        success: false,
        message: 'Unable to send OTP verification email. Please try again later.',
      });
    }

    const refreshedSessionToken = jwt.sign(
      { otpUserId: user._id.toString(), purpose: 'login_otp' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.status(200).json({
      success: true,
      message: `A new 6-digit verification code has been sent to ${maskEmail(user.email)}.`,
      otpSessionToken: refreshedSessionToken,
      maskedEmail: maskEmail(user.email),
      otpExpiresIn: OTP_EXPIRY_MINUTES * 60,
      resendCooldown: OTP_RESEND_COOLDOWN_SECONDS,
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error resending verification code. Please try again.',
    });
  }
};

// POST /api/auth/forgot-password — Step 1: Send 6-digit password-reset OTP
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
        errors: { email: 'Email address is required' },
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!validator.isEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
        errors: { email: 'Please enter a valid email address' },
      });
    }

    const user = await User.findOne({ email: normalizedEmail }).select(
      '+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts +resetOtpLastSentAt +resetVerifiedTokenHash'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No registered account found with this email address.',
        errors: { email: 'No registered account found with this email address.' },
      });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently inactive. Please contact an administrator.',
      });
    }

    if (user.resetOtpLastSentAt) {
      const elapsedMs = Date.now() - user.resetOtpLastSentAt.getTime();
      if (elapsedMs < OTP_RESEND_COOLDOWN_MS && user.resetOtpHash && user.resetOtpExpiresAt > new Date()) {
        const retryAfter = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
        const resetSessionToken = jwt.sign(
          { resetUserId: user._id.toString(), purpose: 'password_reset_otp' },
          process.env.JWT_SECRET,
          { expiresIn: '10m' }
        );
        const remainingExpiresIn = Math.max(
          1,
          Math.ceil((user.resetOtpExpiresAt.getTime() - Date.now()) / 1000)
        );
        return res.status(200).json({
          success: true,
          message: `A password reset code was recently sent to ${maskEmail(user.email)}.`,
          resetSessionToken,
          maskedEmail: maskEmail(user.email),
          otpExpiresIn: remainingExpiresIn,
          resendCooldown: retryAfter,
        });
      }
    }

    const otp = generateOtpCode();
    user.resetOtpHash = hashOtp(user._id.toString(), otp, 'reset');
    user.resetOtpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.resetOtpAttempts = 0;
    user.resetOtpLastSentAt = new Date();
    user.resetVerifiedTokenHash = null;
    await user.save();

    try {
      await sendPasswordResetOtpEmail({
        name: user.name,
        email: user.email,
        otp,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });
    } catch (emailError) {
      clearUserResetOtpFields(user);
      await user.save();
      console.error('Password reset OTP email delivery failed:', emailError);
      return res.status(500).json({
        success: false,
        message: 'Unable to send password reset email. Please try again later.',
      });
    }

    const resetSessionToken = jwt.sign(
      { resetUserId: user._id.toString(), purpose: 'password_reset_otp' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.status(200).json({
      success: true,
      message: `A 6-digit password reset code has been sent to ${maskEmail(user.email)}.`,
      resetSessionToken,
      maskedEmail: maskEmail(user.email),
      otpExpiresIn: OTP_EXPIRY_MINUTES * 60,
      resendCooldown: OTP_RESEND_COOLDOWN_SECONDS,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error processing password reset request.',
    });
  }
};

// POST /api/auth/verify-reset-otp — Step 2: Verify reset OTP before allowing reset
export const verifyResetOtp = async (req, res) => {
  try {
    const { resetSessionToken, otp } = req.body || {};

    const decoded = decodeScopedToken(resetSessionToken, 'password_reset_otp', 'resetUserId');
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Password reset session expired or invalid. Please request a new code.',
      });
    }

    const cleanOtp = typeof otp === 'string' ? otp.trim() : String(otp ?? '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 6-digit numeric verification code.',
      });
    }

    const user = await User.findById(decoded.resetUserId).select(
      '+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts +resetOtpLastSentAt +resetVerifiedTokenHash'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account not found. Please try again.',
      });
    }

    if (user.status === 'inactive') {
      clearUserResetOtpFields(user);
      await user.save();
      return res.status(403).json({
        success: false,
        message: 'Your account is currently inactive. Please contact an administrator.',
      });
    }

    if (!user.resetOtpHash || !user.resetOtpExpiresAt) {
      return res.status(400).json({
        success: false,
        message: 'No active reset code found. Please request a new code.',
      });
    }

    if (Date.now() > user.resetOtpExpiresAt.getTime()) {
      clearUserResetOtpFields(user);
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Password reset code has expired. Please request a new code.',
      });
    }

    if (user.resetOtpAttempts >= MAX_OTP_ATTEMPTS) {
      clearUserResetOtpFields(user);
      await user.save();
      return res.status(429).json({
        success: false,
        message: 'Maximum incorrect verification attempts exceeded. Please request a new code.',
      });
    }

    const isOtpValid = verifyOtpHash(user._id.toString(), cleanOtp, user.resetOtpHash, 'reset');
    if (!isOtpValid) {
      user.resetOtpAttempts += 1;
      const attemptsRemaining = MAX_OTP_ATTEMPTS - user.resetOtpAttempts;
      if (attemptsRemaining <= 0) {
        clearUserResetOtpFields(user);
        await user.save();
        return res.status(429).json({
          success: false,
          message: 'Maximum incorrect verification attempts exceeded. Please request a new code.',
        });
      }
      await user.save();
      return res.status(400).json({
        success: false,
        message: `Invalid verification code. ${attemptsRemaining} attempt(s) remaining.`,
      });
    }

    // Single-use OTP verified — clear reset OTP and issue single-use reset token
    clearUserResetOtpFields(user);
    const resetJti = crypto.randomBytes(16).toString('hex');
    user.resetVerifiedTokenHash = hashResetTokenId(resetJti);
    await user.save();

    const passwordResetToken = jwt.sign(
      { resetUserId: user._id.toString(), purpose: 'password_reset_verified', jti: resetJti },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.status(200).json({
      success: true,
      message: 'OTP verified. Please enter your new password.',
      passwordResetToken,
    });
  } catch (error) {
    console.error('Verify reset OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error verifying password reset code.',
    });
  }
};

// POST /api/auth/resend-reset-otp — Resend password reset OTP with cooldown
export const resendResetOtp = async (req, res) => {
  try {
    const { resetSessionToken } = req.body || {};

    const decoded = decodeScopedToken(resetSessionToken, 'password_reset_otp', 'resetUserId');
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Password reset session expired or invalid. Please start again.',
      });
    }

    const user = await User.findById(decoded.resetUserId).select(
      '+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts +resetOtpLastSentAt +resetVerifiedTokenHash'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found.',
      });
    }

    if (user.status === 'inactive') {
      clearUserResetOtpFields(user);
      await user.save();
      return res.status(403).json({
        success: false,
        message: 'Your account is currently inactive. Please contact an administrator.',
      });
    }

    if (user.resetOtpLastSentAt) {
      const elapsedMs = Date.now() - user.resetOtpLastSentAt.getTime();
      if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
        const retryAfter = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          retryAfter,
          message: `Please wait ${retryAfter}s before requesting a new password reset code.`,
        });
      }
    }

    const otp = generateOtpCode();
    user.resetOtpHash = hashOtp(user._id.toString(), otp, 'reset');
    user.resetOtpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.resetOtpAttempts = 0;
    user.resetOtpLastSentAt = new Date();
    user.resetVerifiedTokenHash = null;
    await user.save();

    try {
      await sendPasswordResetOtpEmail({
        name: user.name,
        email: user.email,
        otp,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });
    } catch (emailError) {
      clearUserResetOtpFields(user);
      await user.save();
      console.error('Resend reset OTP email failed:', emailError);
      return res.status(500).json({
        success: false,
        message: 'Unable to send password reset email. Please try again later.',
      });
    }

    const refreshedResetToken = jwt.sign(
      { resetUserId: user._id.toString(), purpose: 'password_reset_otp' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.status(200).json({
      success: true,
      message: `A new 6-digit password reset code has been sent to ${maskEmail(user.email)}.`,
      resetSessionToken: refreshedResetToken,
      maskedEmail: maskEmail(user.email),
      otpExpiresIn: OTP_EXPIRY_MINUTES * 60,
      resendCooldown: OTP_RESEND_COOLDOWN_SECONDS,
    });
  } catch (error) {
    console.error('Resend reset OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error resending password reset code.',
    });
  }
};

// POST /api/auth/reset-password — Step 3: Set new password & invalidate old sessions
export const resetPassword = async (req, res) => {
  try {
    const { passwordResetToken, newPassword, confirmPassword } = req.body || {};

    const decoded = decodeScopedToken(passwordResetToken, 'password_reset_verified', 'resetUserId');
    if (!decoded || !decoded.jti) {
      return res.status(401).json({
        success: false,
        message: 'Password reset authorization expired or invalid. Please verify OTP again.',
      });
    }

    if (!newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirm password are required.',
      });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    const user = await User.findById(decoded.resetUserId).select(
      '+password +resetVerifiedTokenHash +loginOtpHash +loginOtpExpiresAt +loginOtpAttempts +loginOtpLastSentAt'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found.',
      });
    }

    if (!user.resetVerifiedTokenHash) {
      return res.status(401).json({
        success: false,
        message: 'This password reset link/session has already been used or invalidated.',
      });
    }

    const expectedHash = hashResetTokenId(decoded.jti);
    const a = Buffer.from(expectedHash, 'hex');
    const b = Buffer.from(user.resetVerifiedTokenHash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password reset authorization. Please request a new code.',
      });
    }

    // Update password (hashed by User pre-save bcrypt hook) & invalidate all existing tokens/sessions
    user.password = newPassword;
    user.passwordChangedAt = new Date();
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    user.resetVerifiedTokenHash = null;
    clearUserResetOtpFields(user);
    clearUserOtpFields(user);
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Your password has been reset successfully. Please sign in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error resetting password. Please try again.',
    });
  }
};

// GET /api/auth/me — Verified authenticated user endpoint
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found or session is invalid.',
      });
    }

    return res.status(200).json({
      success: true,
      user: formatSafeUser(user),
    });
  } catch (error) {
    console.error('getMe error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching user profile.',
    });
  }
};

// TEMPORARY CHO EVALUATION FETCH DEMO (disabled in production)
export const choDemoLogin = async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        message: 'Demo login is disabled in production.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration is incomplete.',
      });
    }

    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'CHO Evaluation Demo: Email and password required',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Generate valid JWT token for demo user session
    const token = jwt.sign(
      { id: '507f1f77bcf86cd799439011', role: 'citizen' },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.status(200).json({
      success: true,
      message: 'TEMPORARY CHO EVALUATION FETCH DEMO: Authentication Successful',
      token,
      user: {
        id: '507f1f77bcf86cd799439011',
        name: 'CHO Evaluator',
        email: normalizedEmail,
        role: 'citizen',
        status: 'active',
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'CHO Evaluation Fetch Demo Error',
      error: error.message,
    });
  }
};
