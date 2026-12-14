/**
 * Multer Upload Middleware — CrisisConnect AI
 *
 * Uses memoryStorage so multipart uploads work reliably in serverless
 * environments before streaming to Cloudinary or local disk.
 * Direct browser -> Cloudinary uploads allow up to 10 MB per file;
 * serverless multipart requests enforce <= 4 MB to stay under Vercel's 4.5 MB limit.
 */

import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'evidence');

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
];

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf'];

const MAX_FILES = 5;
const MAX_DIRECT_FILE_SIZE = 10 * 1024 * 1024; // 10 MB direct-to-Cloudinary limit
const MAX_MULTIPART_FILE_SIZE = process.env.VERCEL
  ? 4 * 1024 * 1024 // Stay safely within Vercel 4.5 MB request body limit
  : MAX_DIRECT_FILE_SIZE;

// Backward-compatible alias
const MAX_FILE_SIZE = MAX_DIRECT_FILE_SIZE;

export function generateSafeFilename(originalName = '') {
  const ext = path.extname(originalName).toLowerCase();
  return `evidence_${Date.now()}_${Math.random().toString(16).slice(2, 10)}${ext}`;
}

export function validateEvidenceDescriptor({ originalName, mimetype, size, maxSize = MAX_DIRECT_FILE_SIZE }) {
  if (!originalName || typeof originalName !== 'string' || !originalName.trim()) {
    return 'File name is required.';
  }
  const ext = path.extname(originalName).toLowerCase();
  if (!ALLOWED_MIME_TYPES.includes(mimetype) || !ALLOWED_EXTENSIONS.includes(ext)) {
    return `Invalid file type for "${originalName}". Allowed types: JPEG, PNG, WebP, GIF, PDF.`;
  }
  if (typeof size !== 'number' || Number.isNaN(size) || size <= 0) {
    return `Invalid file size for "${originalName}".`;
  }
  if (size > maxSize) {
    const mbLimit = Math.round((maxSize / (1024 * 1024)) * 10) / 10;
    return `"${originalName}" exceeds the maximum allowed size of ${mbLimit} MB.`;
  }
  return null;
}

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const mimeOk = ALLOWED_MIME_TYPES.includes(file.mimetype);
  const extOk = ALLOWED_EXTENSIONS.includes(ext);

  if (mimeOk && extOk) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Allowed types: JPEG, PNG, WebP, GIF, PDF.'), false);
  }
};

export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: MAX_MULTIPART_FILE_SIZE,
    files: MAX_FILES,
  },
});

export {
  UPLOAD_DIR,
  MAX_FILE_SIZE,
  MAX_DIRECT_FILE_SIZE,
  MAX_MULTIPART_FILE_SIZE,
  MAX_FILES,
  ALLOWED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
};
