import express from 'express';
import { protect, authorize, requirePortal } from '../../middlewares/auth.middleware.js';
import { protectConstructionPartner } from '../../middlewares/constructionPartnerAuth.middleware.js';
import { audit } from '../../utils/audit.js';
import {
  createBuildRequest,
  getMyBuildProjects,
  selectProjectTier,
  submitQuoteDecision,
  fundProjectEscrow,
  getAllAdminBuildProjects,
  routeRequestToQuotingPartner,
  publishThreeTierQuote,
  dispatchConstructingPartner,
  getPartnerWorkspaceProjects,
  submitPartnerThreeTierQuote,
  respondToAwardedProject,
  postPartnerSiteUpdate,
  requestPartnerTrancheSettlement,
} from '../../controller/build/buildConsulting.controller.js';

const router = express.Router();

const buildAdminGuard = [
  protect,
  authorize('SUPER_ADMIN', 'SUB_ADMIN', 'STAFF'),
  requirePortal('home_admin'),
];

// Client BuildHome Portal (User Auth)
router.post('/requests', protect, createBuildRequest);
router.get('/my-projects', protect, getMyBuildProjects);
router.patch('/projects/:id/select-tier', protect, selectProjectTier);
router.patch('/projects/:id/decision', protect, submitQuoteDecision);
router.post('/projects/:id/fund-escrow', protect, fundProjectEscrow);

// Admin BuildHome Operations & Dispatch (Strict Admin/Portal Guard)
router.get('/admin/all', ...buildAdminGuard, getAllAdminBuildProjects);
router.patch(
  '/admin/:id/route-review',
  ...buildAdminGuard,
  audit('BUILD_ROUTE_REVIEW', (req) => ({ targetId: req.params.id })),
  routeRequestToQuotingPartner
);
router.patch(
  '/admin/:id/publish-quote',
  ...buildAdminGuard,
  audit('BUILD_PUBLISH_QUOTE', (req) => ({ targetId: req.params.id })),
  publishThreeTierQuote
);
router.patch(
  '/admin/:id/dispatch-partner',
  ...buildAdminGuard,
  audit('BUILD_DISPATCH_PARTNER', (req) => ({ targetId: req.params.id })),
  dispatchConstructingPartner
);

// Consulting Partner Portal (ConstructionPartner Auth)
router.get('/partner/my-workspace', protectConstructionPartner, getPartnerWorkspaceProjects);
router.post('/partner/projects/:id/submit-quote', protectConstructionPartner, submitPartnerThreeTierQuote);
router.patch('/partner/projects/:id/award-decision', protectConstructionPartner, respondToAwardedProject);
router.post('/partner/projects/:id/site-update', protectConstructionPartner, postPartnerSiteUpdate);
router.post('/partner/projects/:id/settle-tranche', protectConstructionPartner, requestPartnerTrancheSettlement);

export default router;