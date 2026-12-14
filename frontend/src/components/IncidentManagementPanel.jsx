import { useState, useEffect, useCallback } from 'react';
import {
  getAdminIncidents,
  updateAdminIncidentStatus,
  assignAdminIncident,
  getAllUsers,
} from '../services/adminService.js';
import { getEvidenceUrl } from '../services/incidentService.js';

const STATUS_META = {
  reported:    { label: 'Reported',    color: '#A52A3A', bg: 'rgba(165,42,58,0.10)' },
  assigned:    { label: 'Assigned',    color: '#193B63', bg: 'rgba(25,59,99,0.10)' },
  in_progress: { label: 'In Progress', color: '#7A5000', bg: 'rgba(230,184,74,0.20)' },
  resolved:    { label: 'Resolved',    color: '#1F6E43', bg: 'rgba(31,110,67,0.10)' },
  dismissed:   { label: 'Dismissed',   color: '#534D55', bg: 'rgba(83,77,85,0.10)' },
};

const SEVERITY_META = {
  Critical: { color: '#A52A3A', bg: 'rgba(165,42,58,0.12)' },
  High:     { color: '#641E2B', bg: 'rgba(100,30,43,0.12)' },
  Medium:   { color: '#7A5000', bg: 'rgba(230,184,74,0.20)' },
  Low:      { color: '#193B63', bg: 'rgba(25,59,99,0.10)' },
};

const CATEGORIES = ['Accident', 'Fire', 'Medical Emergency', 'Crime', 'Natural Disaster', 'Other'];
const STATUSES = ['reported', 'assigned', 'in_progress', 'resolved', 'dismissed'];
const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

const inputStyle = {
  width: '100%',
  borderRadius: 8,
  border: '1px solid var(--color-bg-border)',
  background: 'var(--color-bg-base)',
  color: 'var(--color-text-primary)',
  padding: '0.5rem 0.8rem',
  fontSize: '0.84rem',
  outline: 'none',
};

export default function IncidentManagementPanel({ onIncidentsChanged }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalIncidents, setTotalIncidents] = useState(0);
  const limit = 10;

  // Detail & management modal state
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [nextStatus, setNextStatus] = useState('reported');
  const [statusNote, setStatusNote] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [responders, setResponders] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [modalFeedback, setModalFeedback] = useState(null);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (statusFilter !== 'all') params.status = statusFilter;
      if (severityFilter !== 'all') params.severity = severityFilter;
      if (categoryFilter !== 'all') params.category = categoryFilter;

      const data = await getAdminIncidents(params);
      setIncidents(data.incidents ?? []);
      setTotalPages(data.totalPages ?? 1);
      setTotalIncidents(data.total ?? 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load incidents.');
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, statusFilter, severityFilter, categoryFilter]);

  const fetchResponders = useCallback(async () => {
    try {
      const data = await getAllUsers({ limit: 100, status: 'active' });
      const staff = (data.users ?? []).filter((u) => ['responder', 'admin'].includes(u.role));
      setResponders(staff);
    } catch {
      // non-critical
    }
  }, []);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  useEffect(() => {
    fetchResponders();
  }, [fetchResponders]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const openIncidentModal = (inc) => {
    setSelectedIncident(inc);
    setNextStatus(inc.status || 'reported');
    setStatusNote('');
    setAssigneeId(inc.assignedTo?._id || '');
    setModalFeedback(null);
  };

  const handleUpdateStatus = async () => {
    if (!selectedIncident) return;
    setActionLoading(true);
    setModalFeedback(null);
    try {
      const res = await updateAdminIncidentStatus(selectedIncident._id, nextStatus, statusNote);
      setSelectedIncident(res.incident);
      setStatusNote('');
      setModalFeedback({ type: 'success', text: res.message || 'Status updated.' });
      setFeedback({ type: 'success', text: `${res.incident.incidentId}: ${res.message}` });
      await fetchIncidents();
      if (onIncidentsChanged) onIncidentsChanged();
    } catch (err) {
      setModalFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update incident status.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignResponder = async () => {
    if (!selectedIncident || !assigneeId) return;
    setActionLoading(true);
    setModalFeedback(null);
    try {
      const res = await assignAdminIncident(selectedIncident._id, assigneeId);
      setSelectedIncident(res.incident);
      setNextStatus(res.incident.status);
      setModalFeedback({ type: 'success', text: res.message || 'Responder assigned.' });
      setFeedback({ type: 'success', text: `${res.incident.incidentId}: ${res.message}` });
      await fetchIncidents();
      if (onIncidentsChanged) onIncidentsChanged();
    } catch (err) {
      setModalFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to assign responder.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Filter & Search Toolbar */}
      <div
        style={{
          background: 'var(--color-bg-elevated)',
          border: '1px solid var(--color-bg-border)',
          borderRadius: 12,
          padding: '0.9rem 1rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem', flex: 1 }}>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search ID, title, location..."
            aria-label="Search incidents"
            style={{ ...inputStyle, maxWidth: 250, minWidth: 190 }}
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filter by status"
            style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}
          >
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s]?.label || s}
              </option>
            ))}
          </select>

          <select
            value={severityFilter}
            onChange={(e) => {
              setPage(1);
              setSeverityFilter(e.target.value);
            }}
            aria-label="Filter by severity"
            style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}
          >
            <option value="all">All Severities</option>
            {SEVERITIES.map((sev) => (
              <option key={sev} value={sev}>{sev}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setPage(1);
              setCategoryFilter(e.target.value);
            }}
            aria-label="Filter by category"
            style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={fetchIncidents}
          style={{
            background: 'var(--color-bg-base)',
            border: '1px solid var(--color-navy)',
            borderRadius: 8,
            padding: '0.45rem 0.9rem',
            color: 'var(--color-navy)',
            cursor: 'pointer',
            fontSize: '0.82rem',
            fontWeight: 600,
          }}
        >
          ↺ Refresh
        </button>
      </div>

      {/* Global Feedback */}
      {feedback && (
        <div
          role="status"
          style={{
            borderRadius: 10,
            padding: '0.75rem 1rem',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            background: feedback.type === 'success' ? 'rgba(31,110,67,0.10)' : 'rgba(165,42,58,0.10)',
            border: `1px solid ${feedback.type === 'success' ? 'var(--color-success)' : 'var(--color-error)'}`,
            color: feedback.type === 'success' ? '#1F6E43' : '#A52A3A',
          }}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          role="alert"
          style={{
            borderRadius: 10,
            padding: '0.75rem 1rem',
            fontSize: '0.85rem',
            background: 'rgba(165,42,58,0.10)',
            border: '1px solid var(--color-error)',
            color: '#A52A3A',
          }}
        >
          {error}
        </div>
      )}

      {/* Incidents Table */}
      <div
        style={{
          background: 'var(--color-bg-elevated)',
          border: '1px solid var(--color-bg-border)',
          borderRadius: 12,
          overflow: 'hidden',
        }}
      >
        {loading ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
            ⏳ Loading incidents…
          </div>
        ) : incidents.length === 0 ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
            No incidents match the current search or filter criteria.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-bg-border)', background: 'var(--color-header-tint)' }}>
                  {['Ref ID', 'Title & Category', 'Location', 'Severity', 'Status', 'Reporter', 'Assigned To', 'Date', 'Action'].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: '0.75rem 0.85rem',
                        color: 'var(--color-brand)',
                        fontWeight: 700,
                        fontSize: '0.74rem',
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        textAlign: i === 8 ? 'right' : 'left',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {incidents.map((inc, idx) => {
                  const sevMeta = SEVERITY_META[inc.severity] ?? SEVERITY_META.Medium;
                  const stMeta = STATUS_META[inc.status] ?? STATUS_META.reported;
                  return (
                    <tr
                      key={inc._id}
                      style={{
                        borderBottom: '1px solid var(--color-bg-border)',
                        background: idx % 2 === 0 ? 'transparent' : 'rgba(41,37,42,0.025)',
                      }}
                    >
                      <td style={{ padding: '0.75rem 0.85rem', fontFamily: 'monospace', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-brand)', whiteSpace: 'nowrap' }}>
                        {inc.incidentId}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', maxWidth: 220 }}>
                        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {inc.title}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                          {inc.category}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', maxWidth: 190, fontSize: '0.78rem', color: 'var(--color-text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={inc.location?.address}>
                        {inc.location?.address || `${inc.location?.latitude}, ${inc.location?.longitude}`}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            color: sevMeta.color,
                            background: sevMeta.bg,
                            border: `1px solid ${sevMeta.color}44`,
                            padding: '2px 9px',
                            borderRadius: 99,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                          }}
                        >
                          {inc.severity}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            color: stMeta.color,
                            background: stMeta.bg,
                            border: `1px solid ${stMeta.color}44`,
                            padding: '2px 9px',
                            borderRadius: 99,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                          }}
                        >
                          {stMeta.label}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', fontSize: '0.78rem', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap' }}>
                        {inc.reportedBy?.name ?? 'Former User'}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', fontSize: '0.78rem', color: inc.assignedTo ? '#193B63' : 'var(--color-text-muted)', fontWeight: inc.assignedTo ? 600 : 400, whiteSpace: 'nowrap' }}>
                        {inc.assignedTo?.name ?? 'Unassigned'}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', fontSize: '0.76rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                        {inc.createdAt ? new Date(inc.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => openIncidentModal(inc)}
                          style={{
                            background: 'var(--color-bg-base)',
                            border: '1px solid var(--color-navy)',
                            color: 'var(--color-navy)',
                            borderRadius: 7,
                            padding: '0.32rem 0.75rem',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          View / Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div
          style={{
            borderTop: '1px solid var(--color-bg-border)',
            background: 'var(--color-bg-base)',
            padding: '0.75rem 1rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            fontSize: '0.78rem',
            color: 'var(--color-text-secondary)',
          }}
        >
          <span>Showing {incidents.length} of {totalIncidents} incident(s)</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{
                background: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-bg-border)',
                color: 'var(--color-text-primary)',
                borderRadius: 7,
                padding: '0.35rem 0.8rem',
                fontWeight: 600,
                cursor: page <= 1 || loading ? 'not-allowed' : 'pointer',
                opacity: page <= 1 || loading ? 0.45 : 1,
              }}
            >
              Previous
            </button>
            <span>Page {page} of {totalPages}</span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{
                background: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-bg-border)',
                color: 'var(--color-text-primary)',
                borderRadius: 7,
                padding: '0.35rem 0.8rem',
                fontWeight: 600,
                cursor: page >= totalPages || loading ? 'not-allowed' : 'pointer',
                opacity: page >= totalPages || loading ? 0.45 : 1,
              }}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Incident Details & Management Modal */}
      {selectedIncident && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.65)',
            padding: '1rem',
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            style={{
              width: '100%',
              maxWidth: 740,
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: 16,
              border: '1px solid var(--color-bg-border)',
              background: 'var(--color-bg-elevated)',
              boxShadow: '0 20px 50px rgba(0,0,0,0.25)',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                background: 'var(--color-header-tint)',
                borderBottom: '1px solid var(--color-bg-border)',
                padding: '1.1rem 1.5rem',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.82rem', color: 'var(--color-brand)' }}>
                    {selectedIncident.incidentId}
                  </span>
                  <span
                    style={{
                      color: (STATUS_META[selectedIncident.status] ?? STATUS_META.reported).color,
                      background: (STATUS_META[selectedIncident.status] ?? STATUS_META.reported).bg,
                      border: `1px solid ${(STATUS_META[selectedIncident.status] ?? STATUS_META.reported).color}44`,
                      padding: '2px 9px',
                      borderRadius: 99,
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    {(STATUS_META[selectedIncident.status] ?? STATUS_META.reported).label}
                  </span>
                  <span
                    style={{
                      color: (SEVERITY_META[selectedIncident.severity] ?? SEVERITY_META.Medium).color,
                      background: (SEVERITY_META[selectedIncident.severity] ?? SEVERITY_META.Medium).bg,
                      border: `1px solid ${(SEVERITY_META[selectedIncident.severity] ?? SEVERITY_META.Medium).color}44`,
                      padding: '2px 9px',
                      borderRadius: 99,
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    {selectedIncident.severity}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: 6 }}>
                  {selectedIncident.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                style={{
                  background: 'var(--color-bg-elevated)',
                  border: '1px solid var(--color-bg-border)',
                  borderRadius: 8,
                  width: 32,
                  height: 32,
                  cursor: 'pointer',
                  color: 'var(--color-text-secondary)',
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.4rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              {modalFeedback && (
                <div
                  style={{
                    borderRadius: 8,
                    padding: '0.65rem 0.9rem',
                    fontSize: '0.84rem',
                    background: modalFeedback.type === 'success' ? 'rgba(31,110,67,0.10)' : 'rgba(165,42,58,0.10)',
                    border: `1px solid ${modalFeedback.type === 'success' ? 'var(--color-success)' : 'var(--color-error)'}`,
                    color: modalFeedback.type === 'success' ? '#1F6E43' : '#A52A3A',
                  }}
                >
                  {modalFeedback.text}
                </div>
              )}

              {/* Metadata Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '0.85rem',
                  background: 'var(--color-bg-base)',
                  border: '1px solid var(--color-bg-border)',
                  borderRadius: 10,
                  padding: '0.9rem 1rem',
                  fontSize: '0.82rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Category</div>
                  <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{selectedIncident.category}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Reporter</div>
                  <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                    {selectedIncident.reportedBy?.name ?? 'Former User'}
                  </div>
                  {selectedIncident.reportedBy?.email && (
                    <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>{selectedIncident.reportedBy.email}</div>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Assigned To</div>
                  <div style={{ fontWeight: 600, color: selectedIncident.assignedTo ? '#193B63' : 'var(--color-text-muted)' }}>
                    {selectedIncident.assignedTo?.name ?? 'Unassigned'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Reported On</div>
                  <div style={{ color: 'var(--color-text-primary)' }}>
                    {selectedIncident.createdAt ? new Date(selectedIncident.createdAt).toLocaleString() : '—'}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                  Description
                </div>
                <div
                  style={{
                    background: 'var(--color-bg-base)',
                    border: '1px solid var(--color-bg-border)',
                    borderRadius: 10,
                    padding: '0.85rem 1rem',
                    fontSize: '0.86rem',
                    color: 'var(--color-text-primary)',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {selectedIncident.description}
                </div>
              </div>

              {/* Location */}
              <div
                style={{
                  background: 'var(--color-bg-base)',
                  border: '1px solid var(--color-bg-border)',
                  borderRadius: 10,
                  padding: '0.85rem 1rem',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                  Location &amp; Coordinates
                </div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                  {selectedIncident.location?.address || 'Location provided via coordinates'}
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--color-brand)', marginTop: 2 }}>
                  Lat: {selectedIncident.location?.latitude}, Lng: {selectedIncident.location?.longitude}
                </div>
              </div>

              {/* AI Assessment Summary */}
              {selectedIncident.aiClassification && (
                <div
                  style={{
                    background: 'var(--color-bg-base)',
                    border: '1px solid var(--color-bg-border)',
                    borderRadius: 10,
                    padding: '0.85rem 1rem',
                    fontSize: '0.82rem',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-brand)', textTransform: 'uppercase', marginBottom: 4 }}>
                    AI Assessment
                  </div>
                  <div style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>
                    Predicted Category: {selectedIncident.aiClassification.category} · Assessed Severity: {selectedIncident.aiClassification.severity}
                  </div>
                  {selectedIncident.aiClassification.reasoning && (
                    <div style={{ color: 'var(--color-text-secondary)', fontStyle: 'italic', marginTop: 4 }}>
                      "{selectedIncident.aiClassification.reasoning}"
                    </div>
                  )}
                </div>
              )}

              {/* Evidence */}
              {selectedIncident.evidence?.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                    Evidence Attachments ({selectedIncident.evidence.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {selectedIncident.evidence.map((ev) => (
                      <a
                        key={ev._id || ev.filename}
                        href={getEvidenceUrl(selectedIncident._id, ev.filename)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          padding: '0.4rem 0.75rem',
                          borderRadius: 8,
                          border: '1px solid var(--color-navy)',
                          background: 'var(--color-bg-base)',
                          color: 'var(--color-navy)',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          textDecoration: 'none',
                        }}
                      >
                        📎 {ev.originalName}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Admin Actions: Status Update + Responder Assignment */}
              <div
                style={{
                  border: '1px solid var(--color-bg-border)',
                  borderRadius: 10,
                  padding: '1rem',
                  background: 'var(--color-bg-base)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                }}
              >
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-brand)', textTransform: 'uppercase' }}>
                  Manage Incident Progress
                </div>

                {/* Update Status Row */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center' }}>
                  <select
                    id="admin-incident-status-select"
                    value={nextStatus}
                    disabled={actionLoading}
                    onChange={(e) => setNextStatus(e.target.value)}
                    style={{ ...inputStyle, width: 'auto', minWidth: 160, background: 'var(--color-bg-elevated)', cursor: 'pointer' }}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_META[s]?.label || s}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={statusNote}
                    disabled={actionLoading}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Status / resolution note (optional)..."
                    style={{ ...inputStyle, flex: 1, minWidth: 180, background: 'var(--color-bg-elevated)' }}
                  />

                  <button
                    type="button"
                    id="admin-update-status-btn"
                    disabled={actionLoading}
                    onClick={handleUpdateStatus}
                    style={{
                      background: 'var(--color-crimson)',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: 8,
                      padding: '0.52rem 1rem',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: actionLoading ? 'not-allowed' : 'pointer',
                      opacity: actionLoading ? 0.6 : 1,
                    }}
                  >
                    {actionLoading ? 'Updating…' : 'Update Status'}
                  </button>
                </div>

                {/* Assign Responder Row */}
                {!['resolved', 'dismissed'].includes(selectedIncident.status) && responders.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center', paddingTop: '0.65rem', borderTop: '1px solid var(--color-bg-border)' }}>
                    <select
                      value={assigneeId}
                      disabled={actionLoading}
                      onChange={(e) => setAssigneeId(e.target.value)}
                      style={{ ...inputStyle, flex: 1, minWidth: 200, background: 'var(--color-bg-elevated)', cursor: 'pointer' }}
                    >
                      <option value="">Select Responder to Assign…</option>
                      {responders.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.name} ({r.role}) — {r.email}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={actionLoading || !assigneeId}
                      onClick={handleAssignResponder}
                      style={{
                        background: 'var(--color-navy)',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: 8,
                        padding: '0.52rem 1rem',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: actionLoading || !assigneeId ? 'not-allowed' : 'pointer',
                        opacity: actionLoading || !assigneeId ? 0.55 : 1,
                      }}
                    >
                      Assign Responder
                    </button>
                  </div>
                )}
              </div>

              {/* Status Timeline */}
              {selectedIncident.statusHistory?.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                    Status Progress History
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {[...selectedIncident.statusHistory].reverse().map((entry, idx) => {
                      const st = STATUS_META[entry.status] ?? STATUS_META.reported;
                      return (
                        <div
                          key={idx}
                          style={{
                            fontSize: '0.8rem',
                            padding: '0.5rem 0.75rem',
                            borderRadius: 8,
                            background: 'var(--color-bg-base)',
                            border: '1px solid var(--color-bg-border)',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '0.5rem',
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ color: st.color, fontWeight: 700 }}>{st.label}</span>
                          <span style={{ color: 'var(--color-text-muted)', fontSize: '0.74rem' }}>
                            {entry.changedAt ? new Date(entry.changedAt).toLocaleString() : ''}
                          </span>
                          {entry.changedBy?.name && (
                            <span style={{ color: 'var(--color-navy)', fontSize: '0.75rem', fontWeight: 600 }}>
                              by {entry.changedBy.name}
                            </span>
                          )}
                          {entry.note && (
                            <span style={{ color: 'var(--color-text-secondary)' }}>— {entry.note}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
