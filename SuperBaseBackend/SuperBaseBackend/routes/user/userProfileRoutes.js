import express from 'express';
import {
  getUserProfile,
  updateProfile,
  updateTransactionPin,
  addBankAccount,
  removeBankAccount,
  updateNotifications,
} from '../../controller/user/userProfileController.js';
import { protect } from '../../middlewares/auth.middleware.js'; // Adjust path if needed
import upload from '../../middlewares/upload.js'; // Using your existing memory storage middleware

const router = express.Router();

// Protect all profile routes
router.use(protect);

router.get('/me', getUserProfile);
router.patch('/update', upload.single('avatar'), updateProfile);
router.patch('/pin', updateTransactionPin);
router.post('/bank-accounts', addBankAccount);
router.delete('/bank-accounts/:bankId', removeBankAccount);
router.patch('/profile/notifications', updateNotifications);

export default router;