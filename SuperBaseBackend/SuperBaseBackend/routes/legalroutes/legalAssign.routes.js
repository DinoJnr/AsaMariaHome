import express from 'express';
import { protect, authorize, requirePortal } from '../../middlewares/auth.middleware.js';
import { audit } from '../../utils/audit.js';
import {
  getLegalRequests,
  getLegalCounsels,
  assignLegalCounsel,
  recordAgreedRate,
} from '../../controller/legalcontroller/legalAssign.controller.js';

const router = express.Router();

// Restrict legal desk assignment & rate-setting strictly to authorized admin/staff
router.use(
  protect,
  authorize('SUPER_ADMIN', 'SUB_ADMIN', 'STAFF'),
  requirePortal('home_admin')
);

router.get('/requests', getLegalRequests);
router.get('/counsels', getLegalCounsels);
router.post(
  '/assign',
  audit('LEGAL_ASSIGN_COUNSEL', (req) => ({ targetId: req.body?.activityId })),
  assignLegalCounsel
);
router.post(
  '/negotiation',
  audit('LEGAL_RECORD_RATE', (req) => ({ targetId: req.body?.activityId })),
  recordAgreedRate
);

export default router;