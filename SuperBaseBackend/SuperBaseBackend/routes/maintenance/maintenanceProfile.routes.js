import express from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import {
  updateWorkforcePin,
  addWorkforceBankAccount,
  removeWorkforceBankAccount,
} from '../../controller/maintenance/maintenanceProfile.controller.js';

const router = express.Router();

router.patch('/pin', protect, updateWorkforcePin);
router.post('/bank-accounts', protect, addWorkforceBankAccount);
router.delete('/bank-accounts/:bankId', protect, removeWorkforceBankAccount);

export default router;