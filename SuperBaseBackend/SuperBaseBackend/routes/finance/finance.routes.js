import express from 'express';
import { protect, authorize, requirePortal } from '../../middlewares/auth.middleware.js';
import { audit } from '../../utils/audit.js';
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

// Strictly allow SUPER_ADMIN, FINANCE, or STAFF explicitly assigned to financial_portal
router.use(
  protect,
  authorize('SUPER_ADMIN', 'FINANCE', 'STAFF'),
  requirePortal('financial_portal')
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
router.post(
  '/payouts',
  audit('PAYOUT_CREATE', (req) => ({ metadata: { streamId: req.body?.streamId, amount: req.body?.requestedAmount } })),
  createPayoutRequest
);
router.patch(
  '/payouts/:requestId/stage',
  audit('PAYOUT_STAGE_CHANGE', (req) => ({ targetId: req.params.requestId, metadata: { stage: req.body?.stage } })),
  updatePayoutRequestStage
);

// Active Site Construction Payouts (87.5% Site / 12.5% Platform Split)
router.get('/active-construction', getActiveConstructionProjects);
router.post(
  '/active-construction/:projectId/deposit',
  audit('CONSTRUCTION_DEPOSIT_RECORD', (req) => ({ targetId: req.params.projectId })),
  recordConstructionClientDeposit
);
router.post(
  '/active-construction/:projectId/wire',
  audit('CONSTRUCTION_SITE_WIRE', (req) => ({ targetId: req.params.projectId })),
  executeConstructionSiteWire
);

// Property Caution Fee Deductions (+2.5% Tenant / -2.5% Provider)
router.get('/property-rentals', getPropertyCautionLedgers);
router.post(
  '/property-rentals/deduct',
  audit('CAUTION_DEDUCTION', (req) => ({ targetId: req.body?.propertyId })),
  executePropertyCautionDeduction
);

// Outward Payout Audit History
router.get('/transactions', getOutwardTransactionHistory);

export default router;