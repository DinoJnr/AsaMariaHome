import express from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import {
  getAllPartners,
  togglePartnerVerification,
  togglePartnerStatus,
  updatePartnerProfile,
  getSuperbaseBuildProjects,
  getSuperbaseEcosystem,
} from '../../controller/superbaseadmin/superBasePartner.controller.js';
import {
  getAllUsers,
  adminUpdateUser,
  adminDeleteUser,
} from '../../controller/superbaseadmin/superBaseUser.controller.js';

const router = express.Router();

router.use(protect);

// Partner Management Routes (/superbase/partners)
router.get('/partners', getAllPartners);
router.patch('/partners/:category/:id/verify', togglePartnerVerification);
router.patch('/partners/:category/:id/status', togglePartnerStatus);
router.patch('/partners/:category/:id/profile', updatePartnerProfile);

// Read-Only Build Projects & Ecosystem Directory (/superbase/build-projects & /superbase/ecosystem)
router.get('/build-projects', getSuperbaseBuildProjects);
router.get('/ecosystem', getSuperbaseEcosystem);

// Registered End-Users Management Routes (/superbase/users)
router.get('/users', getAllUsers);
router.patch('/users/:userId', adminUpdateUser);
router.delete('/users/:userId', adminDeleteUser);

export default router;