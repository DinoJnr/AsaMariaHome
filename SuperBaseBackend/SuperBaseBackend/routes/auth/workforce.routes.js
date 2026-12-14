import express from 'express';
import { registerWorkforce, loginWorkforce } from '../../controller/auth/workforce.controller.js';

const router = express.Router();

router.post('/register', registerWorkforce);
router.post('/login', loginWorkforce);

export default router;