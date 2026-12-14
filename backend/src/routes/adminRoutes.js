/**
 * Admin Routes — CrisisConnect AI
 *
 * All routes here are protected by JWT + admin role only.
 */

import { Router } from 'express';
import {
  getAdminStats,
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  updateUserRole,
  getAllIncidentsAdmin,
  updateIncidentStatusAdmin,
  assignIncidentAdmin,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

// Apply JWT + admin-only authorization to all routes in this router
router.use(protect, authorizeRoles('admin'));

// GET /api/admin/dashboard & /api/admin/stats — Dashboard statistics
router.get('/dashboard', getAdminStats);
router.get('/stats', getAdminStats);

// User Management CRUD
router.get('/users', getAllUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// PATCH /api/admin/users/:userId/role — Update user role (backward-compatible)
router.patch('/users/:userId/role', updateUserRole);

// Incident Management (admin-only)
router.get('/incidents', getAllIncidentsAdmin);
router.patch('/incidents/:id/status', updateIncidentStatusAdmin);
router.patch('/incidents/:id/assign', assignIncidentAdmin);

export default router;
