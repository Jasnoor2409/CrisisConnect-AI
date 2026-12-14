import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
} from '../services/adminService.js';

const ROLE_BADGE = {
  admin: { color: '#641E2B', bg: 'rgba(100,30,43,0.10)' },
  responder: { color: '#193B63', bg: 'rgba(25,59,99,0.10)' },
  citizen: { color: '#6E4700', bg: 'rgba(230,184,74,0.20)' },
};

const STATUS_BADGE = {
  active: { color: '#1F6E43', bg: 'rgba(31,110,67,0.10)' },
  inactive: { color: '#A52A3A', bg: 'rgba(165,42,58,0.10)' },
};

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'citizen',
  status: 'active',
};

const inputStyle = {
  width: '100%',
  borderRadius: 8,
  border: '1px solid var(--color-bg-border)',
  background: 'var(--color-bg-base)',
  color: 'var(--color-text-primary)',
  padding: '0.55rem 0.85rem',
  fontSize: '0.85rem',
  outline: 'none',
};

export default function UserManagementPanel({ onUsersChanged }) {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const limit = 10;

  const [modalMode, setModalMode] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [formServerError, setFormServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deletingUser, setDeletingUser] = useState(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.status = statusFilter;

      const data = await getAllUsers(params);
      setUsers(data.users ?? []);
      setTotalPages(data.totalPages ?? 1);
      setTotalUsers(data.total ?? 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingUser(null);
    setFormData(INITIAL_FORM);
    setFormErrors({});
    setFormServerError('');
  };

  const openEditModal = (u) => {
    setModalMode('edit');
    setEditingUser(u);
    setFormData({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'citizen',
      status: u.status || 'active',
    });
    setFormErrors({});
    setFormServerError('');
  };

  const closeModal = () => {
    if (submitting) return;
    setModalMode(null);
    setEditingUser(null);
    setFormErrors({});
    setFormServerError('');
  };

  const validateForm = () => {
    const errors = {};
    const trimmedName = formData.name.trim();
    if (!trimmedName) errors.name = 'Name is required';
    else if (trimmedName.length < 2 || trimmedName.length > 60) {
      errors.name = 'Name must be between 2 and 60 characters';
    }

    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address';
    }

    if (modalMode === 'create') {
      if (!formData.password) errors.password = 'Password is required';
      else if (formData.password.length < 8) errors.password = 'Password must be at least 8 characters';
    } else if (formData.password && formData.password.length < 8) {
      errors.password = 'New password must be at least 8 characters';
    }

    return errors;
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setFormServerError('');
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (modalMode === 'create') {
        const res = await createUser({
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          role: formData.role,
          status: formData.status,
        });
        setFeedback({ type: 'success', text: res.message || `User ${res.user?.name} created.` });
      } else if (modalMode === 'edit' && editingUser) {
        const payload = {
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          role: formData.role,
          status: formData.status,
        };
        if (formData.password) payload.password = formData.password;

        const res = await updateUser(editingUser._id, payload);
        setFeedback({ type: 'success', text: res.message || `User ${res.user?.name} updated.` });
      }

      setModalMode(null);
      setEditingUser(null);
      await fetchUsers();
      if (onUsersChanged) onUsersChanged();
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors) setFormErrors(serverErrors);
      setFormServerError(err.response?.data?.message || 'Unable to save user.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    setDeletingLoading(true);
    setFeedback(null);
    try {
      const res = await deleteUser(deletingUser._id);
      setFeedback({ type: 'success', text: res.message || 'User deleted successfully.' });
      setDeletingUser(null);
      await fetchUsers();
      if (onUsersChanged) onUsersChanged();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete user.',
      });
      setDeletingUser(null);
    } finally {
      setDeletingLoading(false);
    }
  };

  const isEditingSelf = editingUser && currentUser && editingUser._id === currentUser.id;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Action & Filter Bar */}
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
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem', flex: 1 }}>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search users by name or email"
            style={{ ...inputStyle, maxWidth: 280, minWidth: 200 }}
          />

          <select
            value={roleFilter}
            onChange={(e) => {
              setPage(1);
              setRoleFilter(e.target.value);
            }}
            aria-label="Filter by role"
            style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}
          >
            <option value="all">All Roles</option>
            <option value="citizen">Citizen</option>
            <option value="responder">Responder</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filter by account status"
            style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <button
            type="button"
            onClick={fetchUsers}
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
          <button
            type="button"
            id="add-user-btn"
            onClick={openCreateModal}
            style={{
              background: 'var(--color-crimson)',
              border: 'none',
              borderRadius: 8,
              padding: '0.5rem 1rem',
              color: '#FFFFFF',
              cursor: 'pointer',
              fontSize: '0.84rem',
              fontWeight: 700,
            }}
          >
            + Add User
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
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

      {/* Error Banner */}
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

      {/* Users Table */}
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
            ⏳ Loading users…
          </div>
        ) : users.length === 0 ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
            No user accounts match the current search or filter criteria.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-bg-border)', background: 'var(--color-header-tint)' }}>
                  {['Name', 'Email', 'Role', 'Status', 'Registered', 'Actions'].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: '0.75rem 0.9rem',
                        color: 'var(--color-brand)',
                        fontWeight: 600,
                        fontSize: '0.75rem',
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                        textAlign: i === 5 ? 'right' : 'left',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u, idx) => {
                  const isSelf = currentUser && u._id === currentUser.id;
                  const rb = ROLE_BADGE[u.role] ?? ROLE_BADGE.citizen;
                  const sb = STATUS_BADGE[u.status || 'active'] ?? STATUS_BADGE.active;

                  return (
                    <tr
                      key={u._id}
                      style={{
                        borderBottom: '1px solid var(--color-bg-border)',
                        background: idx % 2 === 0 ? 'transparent' : 'rgba(41,37,42,0.025)',
                      }}
                    >
                      <td style={{ padding: '0.75rem 0.9rem', fontWeight: 600, color: 'var(--color-text-primary)', whiteSpace: 'nowrap' }}>
                        {u.name}{' '}
                        {isSelf && (
                          <span
                            style={{
                              marginLeft: 6,
                              fontSize: '0.65rem',
                              padding: '2px 8px',
                              borderRadius: 99,
                              background: 'rgba(100,30,43,0.10)',
                              color: 'var(--color-brand)',
                              border: '1px solid rgba(100,30,43,0.30)',
                            }}
                          >
                            YOU
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap' }}>
                        {u.email}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            color: rb.color,
                            background: rb.bg,
                            border: `1px solid ${rb.color}44`,
                            padding: '3px 10px',
                            borderRadius: 99,
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                          }}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            color: sb.color,
                            background: sb.bg,
                            border: `1px solid ${sb.color}44`,
                            padding: '3px 10px',
                            borderRadius: 99,
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            textTransform: 'capitalize',
                          }}
                        >
                          {u.status || 'active'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', color: 'var(--color-text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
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
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setDeletingUser(u)}
                            title={isSelf ? 'Cannot delete your own logged-in admin account' : 'Delete user'}
                            style={{
                              background: 'rgba(165,42,58,0.10)',
                              border: '1px solid rgba(165,42,58,0.40)',
                              color: '#A52A3A',
                              borderRadius: 7,
                              padding: '0.32rem 0.75rem',
                              fontSize: '0.76rem',
                              fontWeight: 600,
                              cursor: isSelf ? 'not-allowed' : 'pointer',
                              opacity: isSelf ? 0.45 : 1,
                            }}
                          >
                            Delete
                          </button>
                        </div>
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
          <span>
            Showing {users.length} of {totalUsers} user(s)
          </span>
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
            <span>
              Page {page} of {totalPages}
            </span>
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

      {/* Add / Edit Modal */}
      {modalMode && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.7)',
            padding: '1rem',
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            style={{
              width: '100%',
              maxWidth: 440,
              borderRadius: 16,
              border: '1px solid var(--color-bg-border)',
              background: 'var(--color-bg-elevated)',
              padding: '1.5rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                {modalMode === 'create' ? 'Add New User' : 'Update User Account'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', fontSize: '1rem' }}
              >
                ✕
              </button>
            </div>

            {formServerError && (
              <div
                style={{
                  marginBottom: '0.9rem',
                  borderRadius: 8,
                  border: '1px solid var(--color-error)',
                  background: 'rgba(165,42,58,0.10)',
                  padding: '0.6rem 0.8rem',
                  fontSize: '0.8rem',
                  color: '#A52A3A',
                }}
              >
                {formServerError}
              </div>
            )}

            <form onSubmit={handleSaveUser} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData((p) => ({ ...p, name: e.target.value }));
                    setFormErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="Full Name"
                  style={inputStyle}
                />
                {formErrors.name && <p style={{ marginTop: 4, fontSize: '0.74rem', color: '#A52A3A' }}>{formErrors.name}</p>}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData((p) => ({ ...p, email: e.target.value }));
                    setFormErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="user@example.com"
                  style={inputStyle}
                />
                {formErrors.email && <p style={{ marginTop: 4, fontSize: '0.74rem', color: '#A52A3A' }}>{formErrors.email}</p>}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  {modalMode === 'create' ? 'Password' : 'New Password (optional)'}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => {
                    setFormData((p) => ({ ...p, password: e.target.value }));
                    setFormErrors((p) => ({ ...p, password: '' }));
                  }}
                  placeholder={modalMode === 'create' ? 'Minimum 8 characters' : 'Leave blank to keep existing'}
                  style={inputStyle}
                />
                {formErrors.password && <p style={{ marginTop: 4, fontSize: '0.74rem', color: '#A52A3A' }}>{formErrors.password}</p>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                    Role
                  </label>
                  <select
                    value={formData.role}
                    disabled={isEditingSelf}
                    onChange={(e) => setFormData((p) => ({ ...p, role: e.target.value }))}
                    style={{ ...inputStyle, opacity: isEditingSelf ? 0.5 : 1 }}
                  >
                    <option value="citizen">Citizen</option>
                    <option value="responder">Responder</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                    Account Status
                  </label>
                  <select
                    value={formData.status}
                    disabled={isEditingSelf}
                    onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                    style={{ ...inputStyle, opacity: isEditingSelf ? 0.5 : 1 }}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {isEditingSelf && (
                <p style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                  Your own active administrator role and status cannot be downgraded here.
                </p>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.75rem', borderTop: '1px solid var(--color-bg-border)' }}>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  style={{
                    borderRadius: 8,
                    border: '1px solid var(--color-bg-border)',
                    background: 'transparent',
                    padding: '0.45rem 0.9rem',
                    fontSize: '0.82rem',
                    color: 'var(--color-text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    borderRadius: 8,
                    border: 'none',
                    background: 'var(--color-crimson)',
                    padding: '0.45rem 1rem',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    opacity: submitting ? 0.55 : 1,
                  }}
                >
                  {submitting ? 'Saving…' : modalMode === 'create' ? 'Create User' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingUser && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.7)',
            padding: '1rem',
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            style={{
              width: '100%',
              maxWidth: 420,
              borderRadius: 16,
              border: '1px solid rgba(165,42,58,0.55)',
              background: 'var(--color-bg-elevated)',
              padding: '1.5rem',
            }}
          >
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.5rem' }}>
              Confirm User Deletion
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.75rem' }}>
              Are you sure you want to delete <strong>{deletingUser.name}</strong> ({deletingUser.email})?
            </p>
            <p style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
              Existing incident reports and historical records will be preserved safely. Any active incidents assigned to this user will be unassigned.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                disabled={deletingLoading}
                style={{
                  borderRadius: 8,
                  border: '1px solid var(--color-bg-border)',
                  background: 'transparent',
                  padding: '0.45rem 0.9rem',
                  fontSize: '0.82rem',
                  color: 'var(--color-text-secondary)',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                id="confirm-delete-user-btn"
                onClick={handleConfirmDelete}
                disabled={deletingLoading}
                style={{
                  borderRadius: 8,
                  border: 'none',
                  background: 'var(--color-error)',
                  padding: '0.45rem 1rem',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#fff',
                  cursor: 'pointer',
                  opacity: deletingLoading ? 0.55 : 1,
                }}
              >
                {deletingLoading ? 'Deleting…' : 'Delete User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
