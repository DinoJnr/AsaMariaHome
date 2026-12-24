import express from 'express';
import {
  requestForgotPasswordOtp,
  verifyForgotPasswordOtp,
  resetPasswordWithOtp,
} from '../../controller/forgotPassword/forgotPassword.controller.js';

const router = express.Router();

router.post('/request', requestForgotPasswordOtp);
router.post('/verify', verifyForgotPasswordOtp);
router.post('/reset', resetPasswordWithOtp);

export default router;