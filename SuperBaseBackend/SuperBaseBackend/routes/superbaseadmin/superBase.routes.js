import express from 'express';
import { protect, authorize } from '../../middlewares/auth.middleware.js';
import { audit } from '../../utils/audit.js';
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

// Read-only access for SuperBase admins and staff
router.use(protect, authorize('SUPER_ADMIN', 'SUB_ADMIN', 'STAFF'));

router.get('/partners', getAllPartners);
router.get('/build-projects', getSuperbaseBuildProjects);
router.get('/ecosystem', getSuperbaseEcosystem);
router.get('/transactions', getSuperbaseLiveTransactions);
router.get('/users', getAllUsers);

// Destructive & verification writes strictly restricted to SUPER_ADMIN
router.patch(
  '/partners/:category/:id/verify',
  authorize('SUPER_ADMIN'),
  audit('PARTNER_VERIFY_TOGGLE', (req) => ({ targetId: req.params.id, metadata: { category: req.params.category } })),
  togglePartnerVerification
);
router.patch(
  '/partners/:category/:id/status',
  authorize('SUPER_ADMIN'),
  audit('PARTNER_STATUS_TOGGLE', (req) => ({ targetId: req.params.id, metadata: { category: req.params.category } })),
  togglePartnerStatus
);
router.patch(
  '/partners/:category/:id/profile',
  authorize('SUPER_ADMIN'),
  audit('PARTNER_PROFILE_UPDATE', (req) => ({ targetId: req.params.id, metadata: { category: req.params.category } })),
  updatePartnerProfile
);

router.patch(
  '/users/:userId',
  authorize('SUPER_ADMIN'),
  audit('USER_ADMIN_UPDATE', (req) => ({ targetId: req.params.userId })),
  adminUpdateUser
);
router.delete(
  '/users/:userId',
  authorize('SUPER_ADMIN'),
  audit('USER_ADMIN_DELETE', (req) => ({ targetId: req.params.userId })),
  adminDeleteUser
);

export default router;