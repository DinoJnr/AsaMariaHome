import express from 'express';
import { protect, adminOnly } from '../../middlewares/auth.middleware.js';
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
router.get('/admin/overview', protect, adminOnly, getAdminPropertyCareOverview);
router.patch('/admin/tickets/:id/decision', protect, adminOnly, adminReviewTicket);
router.post('/admin/tickets/:id/dispatch', protect, adminOnly, adminDispatchSpecialist);
router.patch('/admin/tickets/:id/approve-materials', protect, adminOnly, adminApproveMaterialFee);
router.patch('/admin/tickets/:id/complete-signoff', protect, adminOnly, adminCompleteAndAutoPayWorkmanship);
router.get('/admin/inquiries', protect, adminOnly, getContactInquiries);
router.post('/admin/inquiries/:id/reply', protect, adminOnly, replyToContactInquiry);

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