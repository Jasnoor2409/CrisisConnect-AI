/**
 * Admin Controller — CrisisConnect AI
 *
 * Feature 16 & Admin Panel Update:
 *   - Real-time dashboard statistics (users + incidents)
 *   - Full User Management CRUD (list with search/filter/pagination, create, update, delete)
 */

import mongoose from 'mongoose';
import validator from 'validator';
import Incident, { sanitizeIncidentForResponse } from '../models/Incident.js';
import User from '../models/User.js';

const VALID_ROLES = ['citizen', 'responder', 'admin'];
const VALID_STATUSES = ['active', 'inactive'];
const VALID_INCIDENT_STATUSES = ['reported', 'assigned', 'in_progress', 'resolved', 'dismissed'];
const VALID_INCIDENT_CATEGORIES = ['Accident', 'Fire', 'Medical Emergency', 'Crime', 'Natural Disaster', 'Other'];
const VALID_INCIDENT_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatAdminUser = (user) => ({
  _id: user._id,
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status || 'active',
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/dashboard & GET /api/admin/stats
// Platform-wide statistics (admin only)
// ─────────────────────────────────────────────────────────────────────────────
export const getAdminStats = async (req, res) => {
  try {
    const incidentFilter = {};
    if (req.query.status && ['reported', 'assigned', 'in_progress', 'resolved', 'dismissed'].includes(req.query.status)) {
      incidentFilter.status = req.query.status;
    }
    if (req.query.search && req.query.search.trim()) {
      const safeSearch = escapeRegex(req.query.search.trim());
      incidentFilter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { incidentId: { $regex: safeSearch, $options: 'i' } },
        { category: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalIncidents,
      statusCounts,
      severityCounts,
      categoryCounts,
      recentIncidents,
      totalUsers,
      userRoleCounts,
      userStatusCounts,
      resolvedToday,
    ] = await Promise.all([
      Incident.countDocuments(),
      Incident.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Incident.aggregate([
        { $group: { _id: '$severity', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Incident.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Incident.find(incidentFilter)
        .sort({ createdAt: -1 })
        .limit(15)
        .populate('reportedBy', 'name email')
        .populate('assignedTo', 'name email role')
        .lean(),
      User.countDocuments(),
      User.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ]),
      User.aggregate([
        { $group: { _id: { $ifNull: ['$status', 'active'] }, count: { $sum: 1 } } },
      ]),
      Incident.countDocuments({
        status: 'resolved',
        resolvedAt: { $gte: startOfToday },
      }),
    ]);

    const toCountMap = (rows, defaults = {}) =>
      rows.reduce((acc, cur) => {
        if (cur._id) acc[cur._id] = cur.count;
        return acc;
      }, { ...defaults });

    const statusMap = toCountMap(statusCounts, {
      reported: 0,
      assigned: 0,
      in_progress: 0,
      resolved: 0,
      dismissed: 0,
    });
    const severityMap = toCountMap(severityCounts);
    const categoryMap = toCountMap(categoryCounts);
    const roleMap = toCountMap(userRoleCounts, {
      citizen: 0,
      responder: 0,
      admin: 0,
    });
    const userStatusMap = toCountMap(userStatusCounts, {
      active: 0,
      inactive: 0,
    });

    return res.status(200).json({
      success: true,
      stats: {
        incidents: {
          total: totalIncidents,
          byStatus: statusMap,
          bySeverity: severityMap,
          byCategory: categoryMap,
          resolvedToday,
        },
        users: {
          total: totalUsers,
          citizens: roleMap.citizen || 0,
          responders: roleMap.responder || 0,
          admins: roleMap.admin || 0,
          byRole: roleMap,
          byStatus: userStatusMap,
        },
        recentIncidents: recentIncidents.map(sanitizeIncidentForResponse),
      },
    });
  } catch (error) {
    console.error('Admin Stats error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching admin statistics.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/users — List all users with search, role/status filter, pagination
// ─────────────────────────────────────────────────────────────────────────────
export const getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role && VALID_ROLES.includes(req.query.role)) {
      filter.role = req.query.role;
    }

    if (req.query.status && VALID_STATUSES.includes(req.query.status)) {
      if (req.query.status === 'active') {
        filter.$or = [{ status: 'active' }, { status: { $exists: false } }];
      } else {
        filter.status = 'inactive';
      }
    }

    if (req.query.search && req.query.search.trim()) {
      const safeSearch = escapeRegex(req.query.search.trim());
      const searchConditions = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: users.length,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      users: users.map(formatAdminUser),
    });
  } catch (error) {
    console.error('Get All Users error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching users.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/admin/users — Create a new user (admin only)
// ─────────────────────────────────────────────────────────────────────────────
export const createUser = async (req, res) => {
  try {
    const { name, email, password, role = 'citizen', status = 'active' } = req.body;
    const errors = {};

    const trimmedName = typeof name === 'string' ? name.trim() : '';
    if (!trimmedName) {
      errors.name = 'Name is required';
    } else if (trimmedName.length < 2 || trimmedName.length > 60) {
      errors.name = 'Name must be between 2 and 60 characters';
    }

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail) {
      errors.email = 'Email is required';
    } else if (!validator.isEmail(normalizedEmail)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!password || typeof password !== 'string') {
      errors.password = 'Password is required';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    if (!VALID_ROLES.includes(role)) {
      errors.role = `Role must be one of: ${VALID_ROLES.join(', ')}`;
    }

    if (!VALID_STATUSES.includes(status)) {
      errors.status = `Status must be one of: ${VALID_STATUSES.join(', ')}`;
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors,
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
        errors: { email: 'An account with this email already exists' },
      });
    }

    // Password hashing is handled by the User model pre-save hook (bcrypt salt 12)
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password,
      role,
      status,
    });

    return res.status(201).json({
      success: true,
      message: 'User created successfully.',
      user: formatAdminUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
        errors: { email: 'An account with this email already exists' },
      });
    }
    if (error.name === 'ValidationError') {
      const errors = {};
      Object.keys(error.errors).forEach((field) => {
        errors[field] = error.errors[field].message;
      });
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0] || 'Validation failed',
        errors,
      });
    }
    console.error('Create User error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating user.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/admin/users/:id — Update user details (admin only)
// ─────────────────────────────────────────────────────────────────────────────
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID format.' });
    }

    const user = await User.findById(id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const { name, email, role, status, password } = req.body;
    const errors = {};

    if (name !== undefined) {
      const trimmedName = typeof name === 'string' ? name.trim() : '';
      if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 60) {
        errors.name = 'Name must be between 2 and 60 characters';
      } else {
        user.name = trimmedName;
      }
    }

    if (email !== undefined) {
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!normalizedEmail || !validator.isEmail(normalizedEmail)) {
        errors.email = 'Please enter a valid email address';
      } else if (normalizedEmail !== user.email) {
        const duplicate = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
        if (duplicate) {
          return res.status(409).json({
            success: false,
            message: 'Another account with this email already exists',
            errors: { email: 'Another account with this email already exists' },
          });
        }
        user.email = normalizedEmail;
      }
    }

    if (role !== undefined) {
      if (!VALID_ROLES.includes(role)) {
        errors.role = `Role must be one of: ${VALID_ROLES.join(', ')}`;
      } else if (id === req.user.id && role !== user.role) {
        return res.status(400).json({
          success: false,
          message: 'Administrators cannot change their own role.',
        });
      } else {
        user.role = role;
      }
    }

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        errors.status = `Status must be one of: ${VALID_STATUSES.join(', ')}`;
      } else if (id === req.user.id && status === 'inactive') {
        return res.status(400).json({
          success: false,
          message: 'Administrators cannot deactivate their own account.',
        });
      } else {
        user.status = status;
      }
    }

    if (password !== undefined && password !== '') {
      if (typeof password !== 'string' || password.length < 8) {
        errors.password = 'Password must be at least 8 characters';
      } else {
        user.password = password;
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors,
      });
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'User updated successfully.',
      user: formatAdminUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Another account with this email already exists',
      });
    }
    if (error.name === 'ValidationError') {
      const errors = {};
      Object.keys(error.errors).forEach((field) => {
        errors[field] = error.errors[field].message;
      });
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0] || 'Validation failed',
        errors,
      });
    }
    console.error('Update User error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating user.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/admin/users/:id — Delete a user safely without deleting incidents
// ─────────────────────────────────────────────────────────────────────────────
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID format.' });
    }

    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own currently logged-in administrator account.',
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Safely unassign active incidents assigned to this user while preserving all incident history
    const activeAssignedIncidents = await Incident.find({
      assignedTo: user._id,
      status: { $in: ['assigned', 'in_progress'] },
    });

    for (const incident of activeAssignedIncidents) {
      const nextStatus = incident.status === 'assigned' ? 'reported' : incident.status;
      incident.assignedTo = null;
      incident.assignedAt = null;
      incident.status = nextStatus;
      incident.statusHistory.push({
        status: nextStatus,
        changedBy: req.user.id,
        note: `Assignee account (${user.name}) removed by administrator; incident unassigned while preserving history.`,
        changedAt: new Date(),
      });
      await incident.save();
    }

    await User.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully. Incident history has been preserved.',
    });
  } catch (error) {
    console.error('Delete User error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting user.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/admin/users/:userId/role — Change a user's role (kept for compatibility)
// ─────────────────────────────────────────────────────────────────────────────
export const updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID format.' });
    }

    if (!role || !VALID_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Role must be one of: ${VALID_ROLES.join(', ')}`,
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Admins cannot change their own role through this endpoint.',
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      message: `User role updated to '${role}'.`,
      user: formatAdminUser(user),
    });
  } catch (error) {
    console.error('Update User Role error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating user role.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/incidents — List all incidents with search, filters, pagination
// ─────────────────────────────────────────────────────────────────────────────
export const getAllIncidentsAdmin = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status && VALID_INCIDENT_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.category && VALID_INCIDENT_CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }
    if (req.query.severity && VALID_INCIDENT_SEVERITIES.includes(req.query.severity)) {
      filter.severity = req.query.severity;
    }
    if (req.query.search && req.query.search.trim()) {
      const safeSearch = escapeRegex(req.query.search.trim());
      filter.$or = [
        { incidentId: { $regex: safeSearch, $options: 'i' } },
        { title: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
        { 'location.address': { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const [incidents, total] = await Promise.all([
      Incident.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('reportedBy', 'name email role')
        .populate('assignedTo', 'name email role')
        .populate('assignedBy', 'name email role')
        .populate('statusHistory.changedBy', 'name email role')
        .lean(),
      Incident.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: incidents.length,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      incidents: incidents.map(sanitizeIncidentForResponse),
    });
  } catch (error) {
    console.error('Admin Get All Incidents error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching incidents.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/admin/incidents/:id/status — Admin status update with audit trail
// ─────────────────────────────────────────────────────────────────────────────
export const updateIncidentStatusAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid incident ID format.' });
    }

    if (!status || !VALID_INCIDENT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${VALID_INCIDENT_STATUSES.join(', ')}`,
      });
    }

    const incident = await Incident.findById(id);
    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found.' });
    }

    const now = new Date();
    const previousStatus = incident.status;
    incident.status = status;

    if (status === 'resolved') {
      incident.resolvedAt = now;
      if (note && note.trim()) {
        incident.resolutionNote = note.trim();
      }
    }

    incident.statusHistory.push({
      status,
      changedBy: req.user.id,
      note: note && note.trim()
        ? note.trim()
        : `Status updated by administrator from '${previousStatus}' to '${status}'.`,
      changedAt: now,
    });

    await incident.save();

    await incident.populate('reportedBy', 'name email role');
    await incident.populate('assignedTo', 'name email role');
    await incident.populate('statusHistory.changedBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: `Incident status updated to '${status}'.`,
      incident: sanitizeIncidentForResponse(incident),
    });
  } catch (error) {
    console.error('Admin Update Incident Status error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating incident status.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/admin/incidents/:id/assign — Assign responder to an incident
// ─────────────────────────────────────────────────────────────────────────────
export const assignIncidentAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { responderId } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid incident ID format.' });
    }
    if (!responderId || !mongoose.Types.ObjectId.isValid(responderId)) {
      return res.status(400).json({ success: false, message: 'Valid responderId is required.' });
    }

    const [incident, assignee] = await Promise.all([
      Incident.findById(id),
      User.findById(responderId).select('name email role status'),
    ]);

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found.' });
    }
    if (!assignee || assignee.status === 'inactive') {
      return res.status(404).json({ success: false, message: 'Active responder account not found.' });
    }
    if (!['responder', 'admin'].includes(assignee.role)) {
      return res.status(400).json({
        success: false,
        message: 'Incidents can only be assigned to Responder or Admin accounts.',
      });
    }
    if (['resolved', 'dismissed'].includes(incident.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot assign an incident with status '${incident.status}'.`,
      });
    }

    const now = new Date();
    incident.assignedTo = assignee._id;
    incident.assignedAt = now;
    incident.assignedBy = req.user.id;
    if (incident.status === 'reported') {
      incident.status = 'assigned';
    }

    incident.statusHistory.push({
      status: incident.status,
      changedBy: req.user.id,
      note: `Assigned to ${assignee.name} (${assignee.role}) by administrator.`,
      changedAt: now,
    });

    await incident.save();

    await incident.populate('reportedBy', 'name email role');
    await incident.populate('assignedTo', 'name email role');
    await incident.populate('statusHistory.changedBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: `Incident assigned to ${assignee.name}.`,
      incident: sanitizeIncidentForResponse(incident),
    });
  } catch (error) {
    console.error('Admin Assign Incident error:', error);
    return res.status(500).json({ success: false, message: 'Server error assigning incident.' });
  }
};
