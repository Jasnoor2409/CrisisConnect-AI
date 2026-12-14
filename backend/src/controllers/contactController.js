import jwt from 'jsonwebtoken';
import validator from 'validator';
import ContactMessage from '../models/ContactMessage.js';
import { sendContactNotificationEmail } from '../services/emailService.js';

/**
 * Resolve optional user ID from Bearer token if a signed-in user submits the form.
 */
function resolveOptionalUserId(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded?.id || null;
  } catch {
    return null;
  }
}

/**
 * Validate Contact Us payload and return field-level errors if invalid.
 */
function validateContactPayload({ name, email, subject, message }) {
  const errors = {};

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length < 2 || trimmedName.length > 80) {
    errors.name = 'Full name must be between 2 and 80 characters.';
  }

  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedEmail) {
    errors.email = 'Email address is required.';
  } else if (!validator.isEmail(normalizedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  const trimmedSubject = typeof subject === 'string' ? subject.trim() : '';
  if (!trimmedSubject) {
    errors.subject = 'Subject is required.';
  } else if (trimmedSubject.length < 3 || trimmedSubject.length > 150) {
    errors.subject = 'Subject must be between 3 and 150 characters.';
  }

  const trimmedMessage = typeof message === 'string' ? message.trim() : '';
  if (!trimmedMessage) {
    errors.message = 'Message is required.';
  } else if (trimmedMessage.length < 10 || trimmedMessage.length > 2000) {
    errors.message = 'Message must be between 10 and 2000 characters.';
  }

  return {
    errors,
    cleaned: {
      name: trimmedName,
      email: normalizedEmail,
      subject: trimmedSubject,
      message: trimmedMessage,
    },
  };
}

// POST /api/contact — Store contact inquiry in MongoDB and send notification email if configured
export const submitContactMessage = async (req, res) => {
  try {
    const { errors, cleaned } = validateContactPayload(req.body || {});
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Please fix the validation errors in the contact form.',
        errors,
      });
    }

    const userId = resolveOptionalUserId(req);

    const record = await ContactMessage.create({
      ...cleaned,
      user: userId,
    });

    try {
      const delivery = await sendContactNotificationEmail({
        name: record.name,
        email: record.email,
        subject: record.subject,
        message: record.message,
        submittedAt: record.createdAt,
      });

      if (delivery?.messageId) {
        record.emailNotified = true;
        await record.save();
      }
    } catch (mailError) {
      // Non-fatal: inquiry is already saved safely in MongoDB
      console.warn('Contact notification email failed (non-fatal):', mailError.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Thank you for contacting us. Your message has been received.',
      contactMessage: {
        id: record._id,
        name: record.name,
        email: record.email,
        subject: record.subject,
        emailNotified: record.emailNotified,
        createdAt: record.createdAt,
      },
    });
  } catch (error) {
    console.error('Contact form submission error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit your message. Please try again later.',
    });
  }
};

