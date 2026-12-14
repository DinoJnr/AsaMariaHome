import express from 'express';
import {
  getAllWorkers,
  registerWorker,
  updateWorkerAccess,
  toggleWorkerStatus,
  deleteWorker,
} from '../../controller/superbaseadmin/superBaseAccess.controller.js';
import { loginStaffWorker } from '../../controller/auth/staffAuth.controller.js';
import { protect, authorize } from '../../middlewares/auth.middleware.js';

const router = express.Router();

// Public Staff Portal Login Route
router.post('/staff-login', loginStaffWorker);

// Protected Super Admin Worker Management Routes
router.use(protect, authorize('SUPER_ADMIN'));

router.get('/workers', getAllWorkers);
router.post('/workers', registerWorker);
router.put('/workers/:id', updateWorkerAccess);
router.patch('/workers/:id/status', toggleWorkerStatus);
router.delete('/workers/:id', deleteWorker);

export default router;