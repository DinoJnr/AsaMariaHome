import { Router } from 'express';
import upload from '../../middlewares/upload.js'; // Importing your existing upload middleware
import { protect } from '../../middlewares/auth.middleware.js';
import { wrap } from '../../utils/error.js';
import {
  getLegalProfile,
  updateFirmIdentity,
  updateAccountSecurity,
} from '../../controller/legalcontroller/legalProfile.controller.js';

const router = Router();

router.use(protect);

router.get('/profile', wrap(getLegalProfile));
router.put('/profile/firm-identity', wrap(updateFirmIdentity));
router.put('/profile/account-security', upload.single('avatar'), wrap(updateAccountSecurity));

export default router;