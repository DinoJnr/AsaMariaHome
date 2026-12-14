// routes/user/escrow.routes.js
import express from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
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

// Admin Assignment Route
router.patch('/admin/activities/:id/assign', protect, assignActivityTeam);

export default router;