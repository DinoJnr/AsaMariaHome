// routes/agent/agentDashboard.routes.js
import express from 'express';
// Swap for your agent auth middleware if agents use a different one
import { protect } from '../../middlewares/auth.middleware.js';
import { getAgentDashboard } from '../../controller/agent/agentDashboard.controller.js';

const router = express.Router();
router.get('/overview', protect, getAgentDashboard);

export default router;

// index.js:
//   import agentDashboardRoutes from './routes/agent/agentDashboard.routes.js';
//   app.use('/agentDashboard', agentDashboardRoutes);
