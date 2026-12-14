import express from 'express';
import {
  authenticateGateway,
  registerSuperBizAdmin,
  getAllAdmins,
  toggleAdminStatus,
  deleteAdmin,
  loginSuperBizAdmin,
  getAdminProfile,
  updateAdminProfile,
  updateAdminPassword
} from '../../controller/auth/superbizAuth.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';

const router = express.Router();

// Public Routes
router.post('/gate-auth', authenticateGateway);
router.post('/register', registerSuperBizAdmin);
router.post('/login', loginSuperBizAdmin);

// Protected Admin Operations
router.get('/admins', protect, getAllAdmins);
router.patch('/admins/:id/status', protect, toggleAdminStatus);
router.delete('/admins/:id', protect, deleteAdmin);

// Protected Profile Operations
router.get('/profile', protect, getAdminProfile);
router.put('/profile', protect, updateAdminProfile);
router.put('/profile/password', protect, updateAdminPassword);

export default router;