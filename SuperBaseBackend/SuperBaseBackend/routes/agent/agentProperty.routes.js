import express from 'express';
import upload from '../../middlewares/upload.js'; // Use your memory storage upload configuration
import {
  createProperty,
  getAgentProperties,
  getAgentPropertyById,
  updateProperty,
  deleteProperty,
} from '../../controller/agent/agentProperty.controller.js';
import { protect, authorize } from '../../middlewares/auth.middleware.js';

const router = express.Router();

router.use(protect);
router.use(authorize('agent', 'admin'));

router
  .route('/')
  .post(upload.array('images', 10), createProperty)
  .get(getAgentProperties);

router
  .route('/:id')
  .get(getAgentPropertyById)
  .put(updateProperty)
  .delete(deleteProperty);

export default router;