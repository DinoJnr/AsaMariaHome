import express from 'express';
import { protect, authorize } from '../../middlewares/auth.middleware.js';
import {
  getAllPartners,
  togglePartnerVerification,
  togglePartnerStatus,
  updatePartnerProfile,
  getSuperbaseBuildProjects,
  getSuperbaseEcosystem,
  getSuperbaseLiveTransactions,
} from '../../controller/superbaseadmin/superBasePartner.controller.js';
import {
  getAllUsers,
  adminUpdateUser,
  adminDeleteUser,
} from '../../controller/superbaseadmin/superBaseUser.controller.js';

const router = express.Router();

// Restrict all Superbase endpoints to Superbase administrative roles only
router.use(protect, authorize('SUPER_ADMIN', 'SUB_ADMIN', 'STAFF'));

// Partner Management Routes (/superbase/partners)
router.get('/partners', getAllPartners);
router.patch('/partners/:category/:id/verify', togglePartnerVerification);
router.patch('/partners/:category/:id/status', togglePartnerStatus);
router.patch('/partners/:category/:id/profile', updatePartnerProfile);

// Read-Only Build Projects, Ecosystem & Live Financial Transactions
router.get('/build-projects', getSuperbaseBuildProjects);
router.get('/ecosystem', getSuperbaseEcosystem);
router.get('/transactions', getSuperbaseLiveTransactions);

// Registered End-Users Management Routes (/superbase/users)
router.get('/users', getAllUsers);
router.patch('/users/:userId', adminUpdateUser);
router.delete('/users/:userId', adminDeleteUser);

export default router;