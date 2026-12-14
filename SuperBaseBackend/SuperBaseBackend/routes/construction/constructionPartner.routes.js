import express from 'express';
import { protectConstructionPartner } from '../../middlewares/constructionPartnerAuth.middleware.js';
import {
  registerConstructionPartner,
  loginConstructionPartner,
  getConstructionBankSettings,
  updateConstructionBankSettings,
} from '../../controller/construction/constructionPartner.controller.js';

const router = express.Router();

router.post('/register', registerConstructionPartner);
router.post('/login', loginConstructionPartner);

// Corporate Bank Payout Settings
router.get('/bank-settings', protectConstructionPartner, getConstructionBankSettings);
router.put('/bank-settings', protectConstructionPartner, updateConstructionBankSettings);

export default router;