/**
 * Admin Service — CrisisConnect AI Frontend
 *
 * All HTTP calls to /api/admin/* live here.
 */

import api from './api.js';

// GET /api/admin/dashboard — Platform-wide statistics (with optional search/status filter)
export const getAdminDashboard = async (params = {}) => {
  const response = await api.get('/admin/dashboard', { params });
  return response.data;
};

// GET /api/admin/stats — Backward-compatible alias
export const getAdminStats = async (params = {}) => {
  const response = await api.get('/admin/stats', { params });
  return response.data;
};

// GET /api/admin/users — Paginated, searchable, filterable user list
export const getAllUsers = async (params = {}) => {
  const response = await api.get('/admin/users', { params });
  return response.data;
};

// POST /api/admin/users — Create a new user
export const createUser = async (userData) => {
  const response = await api.post('/admin/users', userData);
  return response.data;
};

// PUT /api/admin/users/:id — Update user details / role / status
export const updateUser = async (id, userData) => {
  const response = await api.put(`/admin/users/${id}`, userData);
  return response.data;
};

// DELETE /api/admin/users/:id — Delete a user safely
export const deleteUser = async (id) => {
  const response = await api.delete(`/admin/users/${id}`);
  return response.data;
};

// PATCH /api/admin/users/:userId/role — Change user role
export const updateUserRole = async (userId, role) => {
  const response = await api.patch(`/admin/users/${userId}/role`, { role });
  return response.data;
};

// GET /api/admin/incidents — Paginated, searchable, filterable incident list
export const getAdminIncidents = async (params = {}) => {
  const response = await api.get('/admin/incidents', { params });
  return response.data;
};

// PATCH /api/admin/incidents/:id/status — Admin status update
export const updateAdminIncidentStatus = async (id, status, note = '') => {
  const response = await api.patch(`/admin/incidents/${id}/status`, { status, note });
  return response.data;
};

// PATCH /api/admin/incidents/:id/assign — Admin responder assignment
export const assignAdminIncident = async (id, responderId) => {
  const response = await api.patch(`/admin/incidents/${id}/assign`, { responderId });
  return response.data;
};
