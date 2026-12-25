import express from 'express';
import { protect, requirePortal } from '../../middlewares/auth.middleware.js';
import upload from '../../middlewares/upload.js';
import {
  getTenantMaintenanceOverview,
  createTenantMaintenanceRequest,
  getAdminPropertyCareOverview,
  adminReviewTicket,
  adminDispatchSpecialist,
  adminApproveMaterialFee,
  adminCompleteAndAutoPayWorkmanship,
  getWorkerPortalOverview,
  workerJobDecision,
  workerUploadInspectionPhotos,
  workerSubmitQuotation,
  workerUploadPurchaseReceipts,
  workerSubmitCompletionProof,
  workerRequestWithdrawal,
  workerUpdateProfile,
  getContactInquiries,
  createContactInquiry,
  replyToContactInquiry,
  workerUpdateDutyStatus,
} from '../../controller/maintenance/maintenance.controller.js';

const router = express.Router();
const propertyCareAccess = requirePortal('property_care');

// Public / Tenant Contact Submission
router.post('/inquiries', createContactInquiry);

// Tenant Residential Maintenance Routes
router.get('/tenant/overview', protect, getTenantMaintenanceOverview);
router.post(
  '/tenant/requests',
  protect,
  upload.array('photos', 5),
  createTenantMaintenanceRequest
);

// Property Care Admin Desk Routes
router.get('/admin/overview', protect, propertyCareAccess, getAdminPropertyCareOverview);
router.patch('/admin/tickets/:id/decision', protect, propertyCareAccess, adminReviewTicket);
router.post('/admin/tickets/:id/dispatch', protect, propertyCareAccess, adminDispatchSpecialist);
router.patch('/admin/tickets/:id/approve-materials', protect, propertyCareAccess, adminApproveMaterialFee);
router.patch('/admin/tickets/:id/complete-signoff', protect, propertyCareAccess, adminCompleteAndAutoPayWorkmanship);
router.get('/admin/inquiries', protect, propertyCareAccess, getContactInquiries);
router.post('/admin/inquiries/:id/reply', protect, propertyCareAccess, replyToContactInquiry);

// Field Service Specialist Portal Routes
router.get('/worker/overview', protect, getWorkerPortalOverview);
router.patch('/worker/jobs/:id/decision', protect, workerJobDecision);
router.post(
  '/worker/jobs/:id/inspection-photos',
  protect,
  upload.array('photos', 5),
  workerUploadInspectionPhotos
);
router.post('/worker/jobs/:id/quotation', protect, workerSubmitQuotation);
router.post(
  '/worker/jobs/:id/receipts',
  protect,
  upload.fields([
    { name: 'receiptPhotos', maxCount: 6 },
    { name: 'purchasedItemsPhotos', maxCount: 6 },
  ]),
  workerUploadPurchaseReceipts
);
router.post(
  '/worker/jobs/:id/completion-proof',
  protect,
  upload.fields([
    { name: 'beforePhoto', maxCount: 1 },
    { name: 'afterPhoto', maxCount: 1 },
  ]),
  workerSubmitCompletionProof
);
router.post('/worker/wallet/withdraw', protect, workerRequestWithdrawal);
router.patch(
  '/worker/profile',
  protect,
  upload.fields([
    { name: 'governmentId', maxCount: 1 },
    { name: 'tradeCertificates', maxCount: 10 },
  ]),
  workerUpdateProfile
);

router.patch('/worker/duty-status', protect, workerUpdateDutyStatus);

export default router;