import express from 'express';
import { protect, authorize } from '../../middlewares/auth.middleware.js';
import {
  getFinancialDashboardOverview,
  getAgentFeeLedger,
  getLegalFeeLedger,
  getFieldWorkforceLedger,
  getConstructionFeeLedger,
  getActiveConstructionProjects,
  recordConstructionClientDeposit,
  executeConstructionSiteWire,
  getCautionRefundLedger,
  createPayoutRequest,
  updatePayoutRequestStage,
  getPropertyCautionLedgers,
  executePropertyCautionDeduction,
  getOutwardTransactionHistory,
} from '../../controller/finance/finance.controller.js';

const router = express.Router();

// Protect all Finance Console endpoints
router.use(protect);
router.use(
  authorize('FINANCE', 'ADMIN', 'SUPER_ADMIN', 'SUB_ADMIN', 'AGENCY_ADMIN', 'STAFF', 'WORKFORCE')
);

// Dashboard Overview
router.get('/dashboard', getFinancialDashboardOverview);

// Individual Stream Ledgers
router.get('/agent-fee', getAgentFeeLedger);
router.get('/legal-fee', getLegalFeeLedger);
router.get('/fieldwork-force', getFieldWorkforceLedger);
router.get('/construction-fee', getConstructionFeeLedger);
router.get('/caution-refund', getCautionRefundLedger);

// Unified Payout Creation & Stage Transitions (INITIATED -> IN_PROGRESS -> PAID)
router.post('/payouts', createPayoutRequest);
router.patch('/payouts/:requestId/stage', updatePayoutRequestStage);

// Active Site Construction Payouts (87.5% Site / 12.5% Platform Split)
router.get('/active-construction', getActiveConstructionProjects);
router.post('/active-construction/:projectId/deposit', recordConstructionClientDeposit);
router.post('/active-construction/:projectId/wire', executeConstructionSiteWire);

// Property Caution Fee Deductions (+2.5% Tenant / -2.5% Provider)
router.get('/property-rentals', getPropertyCautionLedgers);
router.post('/property-rentals/deduct', executePropertyCautionDeduction);

// Outward Payout Audit History
router.get('/transactions', getOutwardTransactionHistory);

export default router;