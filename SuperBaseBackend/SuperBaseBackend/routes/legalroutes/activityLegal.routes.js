import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { wrap } from '../../utils/error.js';
import { getMyActivities, requestAgent, payLegalFee } from '../../controller/legalcontroller/activityLegal.controller.js';
import {
  getLegalPayoutOverview,
  requestLegalWithdrawal,
} from '../../controller/legalcontroller/legalEscrow.controller.js';

const router = Router();
router.use(protect); // clients only need to be signed in (NOT adminOnly): every handler reads req.user._id

router.get('/activities', wrap(getMyActivities));
router.post('/activities/:id/request-agent', wrap(requestAgent));
router.post('/activities/:id/pay-legal-fee', wrap(payLegalFee));
router.get('/legal/payout-overview', wrap(getLegalPayoutOverview));
router.post('/legal/withdraw', wrap(requestLegalWithdrawal));
export default router; // ADJUST the mount path/route names to match your escrow.api.js