import express from 'express';
import { registerAgent, loginAgent } from '../../controller/auth/agentAuth.controller.js';

const router = express.Router();

// Handles Agent/Developer Registration & Login
router.post('/register', registerAgent);
router.post('/login', loginAgent);

export default router;