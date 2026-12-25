import express from 'express';
import { protect, authorize, requirePortal } from '../../middlewares/auth.middleware.js';
import { audit } from '../../utils/audit.js';
import {
  getEscrowQuote,
  initiateEscrow,
  getMyActivities,
  requestAgentAssignment,
  payLegalFee,
  assignActivityTeam,
} from '../../controller/user/escrow.controller.js';

const router = express.Router();

// User Escrow & Activity Routes
router.get('/escrow/quote/:propertyId', protect, getEscrowQuote);
router.post('/escrow/initiate', protect, initiateEscrow);
router.get('/activities', protect, getMyActivities);
router.post('/activities/:id/request-agent', protect, requestAgentAssignment);
router.post('/activities/:id/pay-legal-fee', protect, payLegalFee);

// Admin Assignment Route (Strict Admin/Portal Guard)
router.patch(
  '/admin/activities/:id/assign',
  protect,
  authorize('SUPER_ADMIN', 'SUB_ADMIN', 'STAFF'),
  requirePortal('home_admin'),
  audit('ESCROW_ASSIGN_TEAM', (req) => ({ targetId: req.params.id })),
  assignActivityTeam
);

export default router;