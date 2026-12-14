import express from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { protectConstructionPartner } from '../../middlewares/constructionPartnerAuth.middleware.js';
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

// Client BuildHome Portal (User Auth)
router.post('/requests', protect, createBuildRequest);
router.get('/my-projects', protect, getMyBuildProjects);
router.patch('/projects/:id/select-tier', protect, selectProjectTier);
router.patch('/projects/:id/decision', protect, submitQuoteDecision);
router.post('/projects/:id/fund-escrow', protect, fundProjectEscrow);

// Admin BuildHome Operations & Dispatch (Admin User Auth)
router.get('/admin/all', protect, getAllAdminBuildProjects);
router.patch('/admin/:id/route-review', protect, routeRequestToQuotingPartner);
router.patch('/admin/:id/publish-quote', protect, publishThreeTierQuote);
router.patch('/admin/:id/dispatch-partner', protect, dispatchConstructingPartner);

// Consulting Partner Portal (ConstructionPartner Auth)
router.get('/partner/my-workspace', protectConstructionPartner, getPartnerWorkspaceProjects);
router.post('/partner/projects/:id/submit-quote', protectConstructionPartner, submitPartnerThreeTierQuote);
router.patch('/partner/projects/:id/award-decision', protectConstructionPartner, respondToAwardedProject);
router.post('/partner/projects/:id/site-update', protectConstructionPartner, postPartnerSiteUpdate);
router.post('/partner/projects/:id/settle-tranche', protectConstructionPartner, requestPartnerTrancheSettlement);

export default router;