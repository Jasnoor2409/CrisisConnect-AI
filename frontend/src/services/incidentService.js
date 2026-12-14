/**
 * Incident Service — CrisisConnect AI Frontend
 *
 * All HTTP calls to /api/incidents/* live here.
 * Uses the shared Axios instance (src/services/api.js) which automatically
 * attaches the JWT Bearer token and handles 401 session expiry.
 */

import axios from 'axios';
import api, { API_BASE_URL } from './api.js';

export const MAX_EVIDENCE_FILES = 5;
export const MAX_EVIDENCE_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB direct upload limit
export const ALLOWED_EVIDENCE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
];
export const ALLOWED_EVIDENCE_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf'];

// ── Feature 5: Submit new emergency incident report ───────────────────────────
export const createIncident = async (incidentData) => {
  const response = await api.post('/incidents', incidentData);
  return response.data;
};

// ── Feature 7: Citizen's own incident history ─────────────────────────────────
export const getMyIncidents = async () => {
  const response = await api.get('/incidents/my');
  return response.data;
};

// ── Feature 7+: Single incident detail by reference ID or MongoDB ID ──────────
export const getIncidentById = async (incidentId) => {
  const response = await api.get(`/incidents/${incidentId}`);
  return response.data;
};

// ── Feature 12: All incidents — Responder/Admin only ─────────────────────────
export const getAllIncidents = async (params = {}) => {
  const response = await api.get('/incidents', { params });
  return response.data;
};

// ── Feature 13: Assign incident to a responder ────────────────────────────────
export const assignIncident = async (incidentMongoId, responderId = null) => {
  const body = responderId ? { responderId } : {};
  const response = await api.patch(`/incidents/${incidentMongoId}/assign`, body);
  return response.data;
};

// ── Feature 14: Update incident status ───────────────────────────────────────
export const updateIncidentStatus = async (incidentMongoId, status, note = '') => {
  const response = await api.patch(`/incidents/${incidentMongoId}/status`, { status, note });
  return response.data;
};

// ── Feature 15: Upload evidence files (signed direct Cloudinary OR local fallback)
export const uploadEvidence = async (incidentMongoId, files, onProgress) => {
  const fileList = Array.from(files || []);
  if (fileList.length === 0) {
    throw new Error('Please select at least 1 evidence file.');
  }
  if (fileList.length > MAX_EVIDENCE_FILES) {
    throw new Error(`Maximum ${MAX_EVIDENCE_FILES} evidence files allowed per upload.`);
  }

  for (const file of fileList) {
    const ext = file.name.includes('.') ? `.${file.name.split('.').pop().toLowerCase()}` : '';
    if (!ALLOWED_EVIDENCE_MIME_TYPES.includes(file.type) || !ALLOWED_EVIDENCE_EXTS.includes(ext)) {
      throw new Error(`"${file.name}" has an unsupported file type. Allowed: JPEG, PNG, WebP, GIF, PDF.`);
    }
    if (file.size <= 0 || file.size > MAX_EVIDENCE_FILE_SIZE_BYTES) {
      throw new Error(`"${file.name}" exceeds the maximum allowed size of 10 MB.`);
    }
  }

  // Step 1: Request upload mode & signed Cloudinary parameters from backend
  const signRes = await api.post(`/incidents/${incidentMongoId}/evidence/sign`, {
    files: fileList.map((f) => ({
      originalName: f.name,
      mimetype: f.type,
      size: f.size,
    })),
  });

  const signData = signRes.data;

  // Step 2A: Local development fallback (no Cloudinary env vars configured)
  if (signData.mode === 'local') {
    const serverMax = signData.maxFileSize || MAX_EVIDENCE_FILE_SIZE_BYTES;
    for (const file of fileList) {
      if (file.size > serverMax) {
        const mb = Math.round((serverMax / (1024 * 1024)) * 10) / 10;
        throw new Error(`"${file.name}" exceeds the ${mb} MB upload limit.`);
      }
    }

    const formData = new FormData();
    fileList.forEach((file) => {
      formData.append('evidence', file);
    });

    const response = await api.post(`/incidents/${incidentMongoId}/evidence`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress
        ? (progressEvent) => {
            if (!progressEvent.total) return;
            const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onProgress(pct);
          }
        : undefined,
    });
    return response.data;
  }

  // Step 2B: Direct browser -> Cloudinary authenticated upload (bypasses Vercel 4.5 MB limit)
  if (signData.mode !== 'cloudinary' || !Array.isArray(signData.uploads)) {
    throw new Error('Unexpected response from evidence upload preparation.');
  }

  const uploadedAssets = [];
  const totalBytes = fileList.reduce((sum, f) => sum + f.size, 0) || 1;
  let completedBytes = 0;

  try {
    for (let i = 0; i < fileList.length; i += 1) {
      const file = fileList[i];
      const spec = signData.uploads[i];
      const cloudForm = new FormData();
      cloudForm.append('file', file);
      cloudForm.append('api_key', spec.apiKey);
      cloudForm.append('timestamp', String(spec.timestamp));
      cloudForm.append('signature', spec.signature);
      cloudForm.append('folder', spec.folder);
      cloudForm.append('public_id', spec.publicId);
      cloudForm.append('type', spec.type);

      const baseCompleted = completedBytes;
      const cloudRes = await axios.post(spec.uploadUrl, cloudForm, {
        timeout: 60000,
        onUploadProgress: onProgress
          ? (evt) => {
              const currentLoaded = Math.min(file.size, evt.loaded || 0);
              const pct = Math.min(99, Math.round(((baseCompleted + currentLoaded) * 100) / totalBytes));
              onProgress(pct);
            }
          : undefined,
      });

      completedBytes += file.size;
      uploadedAssets.push({
        filename: spec.filename,
        publicId: cloudRes.data.public_id,
        bytes: cloudRes.data.bytes,
        version: cloudRes.data.version,
      });
    }

    // Step 3: Verify uploaded assets on backend & persist metadata in MongoDB
    const confirmRes = await api.post(`/incidents/${incidentMongoId}/evidence/confirm`, {
      uploadToken: signData.uploadToken,
      uploadedAssets,
    });

    if (onProgress) onProgress(100);
    return confirmRes.data;
  } catch (err) {
    // Best-effort cleanup of abandoned partial Cloudinary uploads
    if (uploadedAssets.length > 0 && signData.uploadToken) {
      try {
        await api.post(`/incidents/${incidentMongoId}/evidence/abort`, {
          uploadToken: signData.uploadToken,
          publicIds: uploadedAssets.map((a) => a.publicId),
        });
      } catch {
        // Non-fatal cleanup error
      }
    }
    throw err;
  }
};

// ── Feature 15: Authenticated evidence fetch returning an object Blob URL ─────
// Uses Authorization: Bearer <token> via Axios (never embeds JWT in URL query params).
export const fetchEvidenceBlobUrl = async (incidentMongoId, filename) => {
  const response = await api.get(
    `/incidents/${incidentMongoId}/evidence/${encodeURIComponent(filename)}`,
    { responseType: 'blob' }
  );
  return URL.createObjectURL(response.data);
};

export { API_BASE_URL };
