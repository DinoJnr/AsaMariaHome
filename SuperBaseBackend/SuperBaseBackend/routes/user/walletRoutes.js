import express from 'express';
import {
  getWalletOverview,
  fundWallet,
  withdrawFunds,
  requestCautionRefund
} from '../../controller/user/walletController.js';
import { protect } from '../../middlewares/auth.middleware.js'; // Adjust to your auth middleware

const router = express.Router();

router.use(protect);

router.get('/view', getWalletOverview);
router.post('/topup', fundWallet);
router.post('/withdraw', withdrawFunds);
router.post('/refund-request', requestCautionRefund);

export default router;