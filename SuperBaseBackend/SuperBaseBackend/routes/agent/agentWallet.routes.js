import express from 'express';
import { getAgentWalletDetails, requestBankWithdrawal } from '../../controller/agent/agentWallet.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';

const router = express.Router();

router.get('/wallet', protect, getAgentWalletDetails);
router.post('/wallet/withdraw', protect, requestBankWithdrawal);

export default router;