import { useState, useEffect, useRef } from 'react';
import { fetchEvidenceBlobUrl } from '../services/incidentService.js';

/**
 * Renders an evidence attachment using authenticated API fetches + Blob URLs
 * (no JWT tokens in URL query params) and revokes Blob URLs on cleanup.
 */
export default function EvidenceAttachmentItem({
  incidentId,
  evidence,
  variant = 'card',
}) {
  const isImage = evidence?.mimetype?.startsWith('image/');
  const [thumbBlobUrl, setThumbBlobUrl] = useState(null);
  const [opening, setOpening] = useState(false);
  const [openError, setOpenError] = useState('');
  const tempBlobUrlsRef = useRef([]);

  useEffect(() => {
    let active = true;
    let createdUrl = null;

    if (variant === 'card' && isImage && incidentId && evidence?.filename) {
      fetchEvidenceBlobUrl(incidentId, evidence.filename)
        .then((url) => {
          if (!active) {
            URL.revokeObjectURL(url);
            return;
          }
          createdUrl = url;
          setThumbBlobUrl(url);
        })
        .catch(() => {
          if (active) setThumbBlobUrl(null);
        });
    }

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [incidentId, evidence?.filename, isImage, variant]);

  useEffect(() => {
    const tempUrls = tempBlobUrlsRef.current;
    return () => {
      tempUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleOpenSecureFile = async () => {
    if (!incidentId || !evidence?.filename || opening) return;
    setOpenError('');

    if (thumbBlobUrl) {
      window.open(thumbBlobUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    setOpening(true);
    try {
      const freshUrl = await fetchEvidenceBlobUrl(incidentId, evidence.filename);
      tempBlobUrlsRef.current.push(freshUrl);
      window.open(freshUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setOpenError(err.response?.data?.message || err.message || 'Unable to load file.');
    } finally {
      setOpening(false);
    }
  };

  if (variant === 'chip') {
    return (
      <button
        type="button"
        onClick={handleOpenSecureFile}
        disabled={opening}
        title={openError || evidence.originalName}
        style={{
          padding: '0.4rem 0.75rem',
          borderRadius: 8,
          border: '1px solid var(--color-navy)',
          background: 'var(--color-bg-base)',
          color: 'var(--color-navy)',
          fontSize: '0.78rem',
          fontWeight: 600,
          cursor: opening ? 'wait' : 'pointer',
        }}
      >
        📎 {opening ? 'Opening...' : evidence.originalName}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleOpenSecureFile}
      disabled={opening}
      className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-bg-border)] hover:border-[var(--color-sand)]/40 transition-all group cursor-pointer"
    >
      <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-[var(--color-bg-elevated)] border border-[var(--color-bg-border)] flex items-center justify-center">
        {isImage && thumbBlobUrl ? (
          <img
            src={thumbBlobUrl}
            alt={evidence.originalName}
            className="w-full h-full object-cover"
          />
        ) : isImage ? (
          <svg className="w-5 h-5 text-[var(--color-text-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        ) : (
          <svg className="w-5 h-5 text-[var(--color-sand)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-sand)] truncate transition-colors" title={evidence.originalName}>
          {evidence.originalName}
        </p>
        <p className="text-[11px] text-[var(--color-text-muted)]">
          {(evidence.size / 1024 / 1024).toFixed(2)} MB · {evidence.mimetype?.split('/')[1]?.toUpperCase()}
          {evidence.uploadedAt && ` · ${new Date(evidence.uploadedAt).toLocaleDateString()}`}
        </p>
        {openError && <p className="text-[11px] text-[#A52A3A] mt-0.5">{openError}</p>}
      </div>
      <span className="text-xs text-[var(--color-text-muted)] group-hover:text-[var(--color-sand)] flex-shrink-0 transition-colors">
        {opening ? '…' : '↗'}
      </span>
    </button>
  );
}
