import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  authenticateGateway,
  registerSuperBizAdmin,
  getAllAdmins,
  toggleAdminStatus,
  deleteAdmin,
  loginSuperBizAdmin,
  getAdminProfile,
  updateAdminProfile,
  updateAdminPassword,
} from '../../controller/auth/superbizAuth.controller.js';
import { protect, authorize } from '../../middlewares/auth.middleware.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 login/gate attempts per 15 mins
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
});

// Public Login & Gateway Routes (Rate-Limited)
router.post('/gate-auth', authLimiter, authenticateGateway);
router.post('/login', authLimiter, loginSuperBizAdmin);

// Protected Super Admin Management Routes
router.post('/register', protect, authorize('SUPER_ADMIN'), registerSuperBizAdmin);
router.get('/admins', protect, authorize('SUPER_ADMIN'), getAllAdmins);
router.patch('/admins/:id/status', protect, authorize('SUPER_ADMIN'), toggleAdminStatus);
router.delete('/admins/:id', protect, authorize('SUPER_ADMIN'), deleteAdmin);

// Protected Profile Operations
router.get('/profile', protect, getAdminProfile);
router.put('/profile', protect, updateAdminProfile);
router.put('/profile/password', protect, updateAdminPassword);

export default router;