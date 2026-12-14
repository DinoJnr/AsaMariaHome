import express from 'express';
import {
  getPublicProperties,
  getPublicPropertyById,
} from '../../controller/user/property.controller.js';

const router = express.Router();

// Public Marketplace Routes
router.get('/', getPublicProperties);
router.get('/:id', getPublicPropertyById);

export default router;