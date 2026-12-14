import express from 'express';
import { registerLegal, loginLegal } from '../../controller/auth/legalCounsel.controller.js';

const router = express.Router();

router.post('/register', registerLegal);
router.post('/login', loginLegal);

export default router;