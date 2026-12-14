import express from 'express';
import {
  getAgentProfile,
  updateAgentProfile,
  updateAgentPin,
  addAgentBankAccount,
  removeAgentBankAccount,
  updateAgentNotifications,
} from '../../controller/agent/agentProfileController.js';
import { protect } from '../../middlewares/auth.middleware.js';
import upload from '../../middlewares/upload.js';

const router = express.Router();

// Protect all profile routes
router.use(protect);

router.get('/me', getAgentProfile);
router.patch('/update', upload.single('avatar'), updateAgentProfile);
router.patch('/pin', updateAgentPin);
router.post('/bank-accounts', addAgentBankAccount);
router.delete('/bank-accounts/:bankId', removeAgentBankAccount);
router.patch('/profile/notifications', updateAgentNotifications);

export default router;