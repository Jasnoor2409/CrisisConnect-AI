/**
 * Email Service — CrisisConnect AI
 *
 * Uses Nodemailer with SMTP configuration from environment variables.
 * Requires real SMTP configuration (no Ethereal or dummy email fallback).
 */

import nodemailer from 'nodemailer';

let cachedTransporter = null;

/**
 * Escape HTML special characters before interpolating user data into email templates.
 */
function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Resolve or initialize the Nodemailer transporter.
 */
async function getTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
  let smtpHost = process.env.SMTP_HOST;

  if (!smtpHost && smtpUser && smtpUser.toLowerCase().endsWith('@gmail.com')) {
    smtpHost = 'smtp.gmail.com';
  }

  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT) || 587;
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;

    cachedTransporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
    return cachedTransporter;
  }

  throw new Error('SMTP configuration (SMTP_HOST, SMTP_USER, SMTP_PASS) is required for email delivery.');
}

/**
 * Resolve the sender address.
 */
function getFromAddress() {
  if (process.env.EMAIL_FROM) {
    return process.env.EMAIL_FROM;
  }
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  if (smtpUser) {
    return `"CrisisConnect AI" <${smtpUser}>`;
  }
  return '"CrisisConnect AI" <no-reply@crisisconnect.ai>';
}

/**
 * Shared CrisisConnect AI branded HTML email layout (Deep Forest + Warm Sand).
 */
function buildBrandedLayout({ preheader, title, subtitle, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0c1612;font-family:'Inter',Segoe UI,Arial,sans-serif;color:#f4f1ea;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0c1612;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#1b2d24;border:1px solid #273e32;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#14221c;border-bottom:1px solid #273e32;padding:24px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <div style="font-size:18px;font-weight:700;color:#f4f1ea;letter-spacing:0.02em;">
                      CrisisConnect <span style="color:#d8c7a7;">AI</span>
                    </div>
                    <div style="margin-top:4px;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#d8c7a7;">
                      ${escapeHtml(subtitle)}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#14221c;border-top:1px solid #273e32;padding:18px 28px;font-size:12px;line-height:1.5;color:#708372;">
              <div>This is an automated security and account notification from CrisisConnect AI.</div>
              <div style="margin-top:4px;">&copy; ${new Date().getFullYear()} CrisisConnect AI. Emergency Response &amp; Disaster Management Platform.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Send a welcome email after successful user registration.
 */
export async function sendWelcomeEmail({ name, email, role }) {
  const safeName = escapeHtml(name || 'User');
  const safeRole = escapeHtml(role || 'citizen');
  const safeEmail = escapeHtml(email);

  const subject = 'Welcome to CrisisConnect AI!';

  const html = buildBrandedLayout({
    preheader: `Welcome ${name || 'User'}! You can now use CrisisConnect AI to report incidents and access platform features.`,
    title: subject,
    subtitle: 'Emergency Response & Disaster Management',
    bodyHtml: `
      <h1 style="margin:0 0 14px;font-size:22px;font-weight:700;color:#f4f1ea;">
        Welcome to CrisisConnect AI, ${safeName}!
      </h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#a5b8a6;">
        Thank you for registering with CrisisConnect AI. Your account is ready, and you can now use the platform to report emergency incidents, capture precise locations, track incident updates, and access AI-assisted safety guidance and platform features.
      </p>
      <div style="margin:20px 0;padding:16px 18px;background-color:#14221c;border:1px solid #273e32;border-radius:12px;">
        <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#d8c7a7;margin-bottom:8px;">
          Account Details
        </div>
        <div style="font-size:14px;color:#f4f1ea;margin-bottom:4px;"><strong>Name:</strong> ${safeName}</div>
        <div style="font-size:14px;color:#f4f1ea;margin-bottom:4px;"><strong>Email:</strong> ${safeEmail}</div>
        <div style="font-size:14px;color:#f4f1ea;text-transform:capitalize;"><strong>Role:</strong> ${safeRole}</div>
      </div>
      <div style="margin:18px 0;padding:12px 16px;background-color:rgba(61,139,90,0.16);border:1px solid #3d8b5a;border-radius:10px;font-size:13px;color:#a5e1bb;">
        Your account is active and protected with email OTP verification on login.
      </div>
      <p style="margin:20px 0 0;font-size:14px;line-height:1.6;color:#f4f1ea;">
        Best regards,<br />
        <strong>The CrisisConnect AI Team</strong>
      </p>
    `,
  });

  const text = [
    `Welcome to CrisisConnect AI, ${name || 'User'}!`,
    '',
    'Thank you for registering with CrisisConnect AI. Your account is ready, and you can now use the platform to report emergency incidents, track incident updates, and access its features.',
    '',
    `Name: ${name || 'User'}`,
    `Email: ${email}`,
    `Role: ${role || 'citizen'}`,
    '',
    'Best regards,',
    'The CrisisConnect AI Team',
  ].join('\n');

  return sendMail({ to: email, subject, html, text });
}

/**
 * Send a 6-digit login verification OTP email.
 */
export async function sendLoginOtpEmail({ name, email, otp, expiresInMinutes = 5 }) {
  const safeName = escapeHtml(name || 'User');
  const safeOtp = escapeHtml(otp);

  const subject = `${otp} is your CrisisConnect AI login verification code`;

  const html = buildBrandedLayout({
    preheader: `Your CrisisConnect AI verification code is ${otp}. Expires in ${expiresInMinutes} minutes.`,
    title: 'Login Verification Code – CrisisConnect AI',
    subtitle: 'Two-Factor Email Verification',
    bodyHtml: `
      <h1 style="margin:0 0 12px;font-size:21px;font-weight:700;color:#f4f1ea;">
        Verify Your Sign-In
      </h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#a5b8a6;">
        Hello ${safeName}, use the one-time verification code below to complete your sign-in to CrisisConnect AI:
      </p>
      <div style="margin:24px 0;padding:20px;background-color:#14221c;border:1px solid #d8c7a7;border-radius:12px;text-align:center;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#d8c7a7;margin-bottom:8px;">
          6-Digit Verification Code
        </div>
        <div style="font-size:34px;font-weight:800;letter-spacing:0.28em;color:#f4f1ea;font-family:monospace;">
          ${safeOtp}
        </div>
      </div>
      <p style="margin:0 0 10px;font-size:13px;line-height:1.6;color:#a5b8a6;">
        This code will expire in <strong style="color:#f4f1ea;">${expiresInMinutes} minutes</strong> and can only be used once.
      </p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#708372;">
        If you did not attempt to sign in to CrisisConnect AI, please ignore this email and consider updating your password.
      </p>
    `,
  });

  const text = [
    `Hello ${name || 'User'},`,
    '',
    `Your CrisisConnect AI login verification code is: ${otp}`,
    `This code expires in ${expiresInMinutes} minutes and is single-use.`,
    '',
    'If you did not request this code, please ignore this message.',
  ].join('\n');

  return sendMail({ to: email, subject, html, text });
}

/**
 * Send a 6-digit password-reset verification OTP email.
 */
export async function sendPasswordResetOtpEmail({ name, email, otp, expiresInMinutes = 5 }) {
  const safeName = escapeHtml(name || 'User');
  const safeOtp = escapeHtml(otp);

  const subject = `${otp} is your CrisisConnect AI password reset code`;

  const html = buildBrandedLayout({
    preheader: `Your CrisisConnect AI password reset code is ${otp}. Expires in ${expiresInMinutes} minutes.`,
    title: 'Password Reset Code – CrisisConnect AI',
    subtitle: 'Account Security & Recovery',
    bodyHtml: `
      <h1 style="margin:0 0 12px;font-size:21px;font-weight:700;color:#f4f1ea;">
        Reset Your Password
      </h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#a5b8a6;">
        Hello ${safeName}, we received a request to reset the password for your CrisisConnect AI account. Enter the 6-digit verification code below to continue:
      </p>
      <div style="margin:24px 0;padding:20px;background-color:#14221c;border:1px solid #d8c7a7;border-radius:12px;text-align:center;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#d8c7a7;margin-bottom:8px;">
          Password Reset OTP
        </div>
        <div style="font-size:34px;font-weight:800;letter-spacing:0.28em;color:#f4f1ea;font-family:monospace;">
          ${safeOtp}
        </div>
      </div>
      <p style="margin:0 0 10px;font-size:13px;line-height:1.6;color:#a5b8a6;">
        This code will expire in <strong style="color:#f4f1ea;">${expiresInMinutes} minutes</strong> and can only be used once.
      </p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#708372;">
        If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.
      </p>
    `,
  });

  const text = [
    `Hello ${name || 'User'},`,
    '',
    `Your CrisisConnect AI password reset verification code is: ${otp}`,
    `This code expires in ${expiresInMinutes} minutes and is single-use.`,
    '',
    'If you did not request a password reset, please ignore this email.',
  ].join('\n');

  return sendMail({ to: email, subject, html, text });
}

/**
 * Send a Contact Us inquiry notification to the configured team recipient.
 */
export async function sendContactNotificationEmail({ name, email, subject, message, submittedAt }) {
  const recipient =
    process.env.CONTACT_RECIPIENT_EMAIL || process.env.SMTP_USER || process.env.EMAIL_USER;

  if (!recipient) {
    return null;
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br />');
  const timestamp = submittedAt ? new Date(submittedAt).toUTCString() : new Date().toUTCString();

  const mailSubject = `[CrisisConnect AI Contact] ${subject}`;

  const html = buildBrandedLayout({
    preheader: `New Contact Us inquiry from ${name}: ${subject}`,
    title: 'New Contact Inquiry – CrisisConnect AI',
    subtitle: 'Platform Contact Form Submission',
    bodyHtml: `
      <h1 style="margin:0 0 12px;font-size:21px;font-weight:700;color:#f4f1ea;">
        New Contact Us Message
      </h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#a5b8a6;">
        A visitor submitted an inquiry via the CrisisConnect AI Contact Us form.
      </p>
      <div style="margin:16px 0;padding:16px;background-color:#14221c;border:1px solid #273e32;border-radius:10px;font-size:13px;line-height:1.6;color:#f4f1ea;">
        <div><strong>From:</strong> ${safeName} (&lt;${safeEmail}&gt;)</div>
        <div><strong>Subject:</strong> ${safeSubject}</div>
        <div><strong>Submitted:</strong> ${escapeHtml(timestamp)}</div>
      </div>
      <div style="margin:16px 0 0;padding:16px;background-color:#14221c;border:1px solid #d8c7a7;border-radius:10px;font-size:13px;line-height:1.65;color:#f4f1ea;">
        ${safeMessage}
      </div>
    `,
  });

  const text = [
    'New Contact Us Message – CrisisConnect AI',
    `From: ${name} <${email}>`,
    `Subject: ${subject}`,
    `Submitted: ${timestamp}`,
    '',
    message,
  ].join('\n');

  return sendMail({ to: recipient, subject: mailSubject, html, text });
}

/**
 * Dispatch an email through Nodemailer and return delivery metadata.
 */
async function sendMail({ to, subject, html, text }) {
  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: getFromAddress(),
    to,
    subject,
    html,
    text,
  });

  return {
    messageId: info.messageId,
  };
}
