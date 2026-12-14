import express from 'express';
import { registerUser, loginUser } from '../../controller/auth/userAuth.controller.js';

const router = express.Router();

// Handles Buyer/Tenant Registration & Login
router.post('/register', registerUser);
router.post('/login', loginUser);

export default router;