import express from 'express';
import { getSystemSettings, updateSystemSettings } from '../../controller/settings/systemSettings.controller.js';
import { protect, authorize } from '../../middlewares/auth.middleware.js';

const router = express.Router();

router.use(protect);
router.use(authorize('SUPER_ADMIN'));

router.get('/', getSystemSettings);
router.put('/', updateSystemSettings);

export default router;