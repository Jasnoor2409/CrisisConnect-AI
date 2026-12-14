import { v2 as cloudinary } from 'cloudinary';

let isConfigured = false;

export const ALLOWED_IMAGE_FORMATS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function ensureCloudinaryConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      'Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured.'
    );
  }

  if (!isConfigured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    isConfigured = true;
  }

  return cloudinary;
}

export function getCloudinaryFolder() {
  return (process.env.CLOUDINARY_FOLDER || 'crisisconnect/evidence').replace(/^\/+|\/+$/g, '');
}

/**
 * Create signed direct-upload parameters for browser -> Cloudinary upload
 * using type: 'authenticated' so assets are never publicly deliverable.
 * Never exposes CLOUDINARY_API_SECRET.
 */
export function createSignedDirectUploadParams({ mimetype, safeFilename }) {
  const sdk = ensureCloudinaryConfigured();
  const isPdf = mimetype === 'application/pdf';
  const resourceType = isPdf ? 'raw' : 'image';
  const folder = getCloudinaryFolder();
  const publicId = isPdf ? safeFilename : safeFilename.replace(/\.[^.]+$/, '');
  const fullPublicId = `${folder}/${publicId}`;
  const timestamp = Math.floor(Date.now() / 1000);

  const paramsToSign = {
    folder,
    public_id: publicId,
    timestamp,
    type: 'authenticated',
  };

  const signature = sdk.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET
  );

  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    timestamp,
    signature,
    folder,
    publicId,
    fullPublicId,
    resourceType,
    type: 'authenticated',
  };
}

/**
 * Upload an in-memory buffer directly from backend with type: 'authenticated'.
 */
export function uploadBufferToCloudinary({ buffer, mimetype, safeFilename }) {
  const sdk = ensureCloudinaryConfigured();

  const isPdf = mimetype === 'application/pdf';
  const resourceType = isPdf ? 'raw' : 'image';
  const folder = getCloudinaryFolder();
  const publicId = isPdf ? safeFilename : safeFilename.replace(/\.[^.]+$/, '');

  return new Promise((resolve, reject) => {
    const uploadStream = sdk.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: resourceType,
        type: 'authenticated',
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type || resourceType,
          bytes: result.bytes,
          format: result.format || null,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Verify directly against Cloudinary Admin API that an authenticated upload exists
 * and matches expected constraints before storing metadata in MongoDB.
 */
export async function verifyCloudinaryAsset({ publicId, resourceType, maxBytes }) {
  const sdk = ensureCloudinaryConfigured();
  const resource = await sdk.api.resource(publicId, {
    resource_type: resourceType,
    type: 'authenticated',
  });

  if (!resource || resource.public_id !== publicId) {
    throw new Error('Uploaded asset verification failed: public_id mismatch.');
  }

  if (resource.type && resource.type !== 'authenticated') {
    throw new Error('Uploaded asset must use authenticated delivery.');
  }

  if (typeof resource.bytes !== 'number' || resource.bytes <= 0 || resource.bytes > maxBytes) {
    throw new Error(`Uploaded asset size is invalid or exceeds ${Math.round(maxBytes / (1024 * 1024))} MB limit.`);
  }

  if (resourceType === 'image' && resource.format) {
    const fmt = resource.format.toLowerCase();
    if (!ALLOWED_IMAGE_FORMATS.includes(fmt)) {
      throw new Error(`Unsupported uploaded image format: ${fmt}`);
    }
  }

  return {
    url: resource.secure_url,
    publicId: resource.public_id,
    resourceType: resource.resource_type || resourceType,
    bytes: resource.bytes,
  };
}

/**
 * Generate a short-lived signed download URL for an authenticated Cloudinary asset.
 */
export function getSignedEvidenceDownloadUrl({
  publicId,
  resourceType = 'image',
  mimetype = '',
  filename = '',
  expiresInSeconds = 120,
}) {
  const sdk = ensureCloudinaryConfigured();
  const isPdf = resourceType === 'raw' || mimetype === 'application/pdf';
  const extFromName = filename.includes('.') ? filename.split('.').pop().toLowerCase() : '';
  const format = isPdf ? '' : extFromName || mimetype.split('/')[1] || 'png';
  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;

  return sdk.utils.private_download_url(publicId, format || null, {
    resource_type: isPdf ? 'raw' : resourceType,
    type: 'authenticated',
    expires_at: expiresAt,
  });
}

/**
 * Best-effort cleanup of a Cloudinary authenticated asset on failure or abort.
 */
export async function deleteFromCloudinary(publicId, resourceType = 'image') {
  if (!publicId || !isCloudinaryConfigured()) return;
  const sdk = ensureCloudinaryConfigured();
  try {
    await sdk.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: 'authenticated',
      invalidate: true,
    });
  } catch (error) {
    console.warn('Cloudinary cleanup failed (non-fatal):', error.message);
  }
}
