import express from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import {
  getLegalRequests,
  getLegalCounsels,
  assignLegalCounsel,
  recordAgreedRate,
} from '../../controller/legalcontroller/legalAssign.controller.js';

const router = express.Router();

// Apply auth middleware to all legal assign routes
router.use(protect);

router.get('/requests', getLegalRequests);
router.get('/counsels', getLegalCounsels);
router.post('/assign', assignLegalCounsel);
router.post('/negotiation', recordAgreedRate);

export default router;