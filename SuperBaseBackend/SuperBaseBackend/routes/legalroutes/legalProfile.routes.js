import { Router } from 'express';
import upload from '../../middlewares/upload.js';
import { protect } from '../../middlewares/auth.middleware.js';
import { wrap } from '../../utils/error.js';
import {
  getLegalProfile,
  updateFirmIdentity,
  updateAccountSecurity,
  updateLegalPin,
  addLegalBankAccount,
  removeLegalBankAccount,
} from '../../controller/legalcontroller/legalProfile.controller.js';

const router = Router();

router.use(protect);

router.get('/profile', wrap(getLegalProfile));
router.put('/profile/firm-identity', wrap(updateFirmIdentity));
router.put('/profile/account-security', upload.single('avatar'), wrap(updateAccountSecurity));

// Security PIN & Settlement Bank Accounts
router.patch('/pin', wrap(updateLegalPin));
router.post('/bank-accounts', wrap(addLegalBankAccount));
router.delete('/bank-accounts/:bankId', wrap(removeLegalBankAccount));

export default router;
