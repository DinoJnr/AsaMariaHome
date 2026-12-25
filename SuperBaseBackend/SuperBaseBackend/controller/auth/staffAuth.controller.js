import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { SuperBaseWorker } from '../../models/superbaseadmin/SuperBaseWorker.model.js';
import {
  isAccountLocked,
  recordFailedLogin,
  clearLoginAttempts,
  auditAuth,
} from '../../utils/authSecurity.js';

export const loginStaffWorker = async (req, res) => {
  try {
    const { email, companyEmail, password, portalId } = req.body || {};
    const targetEmail = String(companyEmail || email || '').toLowerCase().trim();

    if (!targetEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Company email and password are required.',
      });
    }

    const worker = await SuperBaseWorker.findOne({ companyEmail: targetEmail });
    if (!worker) {
      await auditAuth(req, { action: 'STAFF_LOGIN', email: targetEmail, role: 'STAFF', status: 'FAILURE', reason: 'NOT_FOUND' });
      return res.status(400).json({
        success: false,
        message: 'Invalid staff credentials.',
      });
    }

    if (isAccountLocked(worker)) {
      await auditAuth(req, { action: 'STAFF_LOGIN', account: worker, role: 'STAFF', status: 'FAILURE', reason: 'LOCKED' });
      return res.status(423).json({
        success: false,
        message: 'Account temporarily locked after too many failed attempts. Try again later.',
      });
    }

    if (worker.accountStatus === 'SUSPENDED') {
      await auditAuth(req, { action: 'STAFF_LOGIN', account: worker, role: 'STAFF', status: 'FAILURE', reason: 'SUSPENDED' });
      return res.status(403).json({
        success: false,
        message: 'Account suspended. Contact SuperBase Administrator.',
      });
    }

    const isMatch = await bcrypt.compare(String(password), worker.password);
    if (!isMatch) {
      const { locked, remaining } = await recordFailedLogin(SuperBaseWorker, worker);
      await auditAuth(req, { action: 'STAFF_LOGIN', account: worker, role: 'STAFF', status: 'FAILURE', reason: locked ? 'LOCKOUT_TRIGGERED' : 'BAD_PASSWORD' });
      return res.status(locked ? 423 : 400).json({
        success: false,
        message: locked
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : `Invalid staff credentials. ${remaining} attempt(s) left.`,
      });
    }

    if (portalId && !worker.hasAllAccess) {
      const isAllowed = worker.allowedPortals && worker.allowedPortals.includes(portalId);
      if (!isAllowed) {
        await auditAuth(req, { action: 'STAFF_LOGIN', account: worker, role: 'STAFF', status: 'FAILURE', reason: `PORTAL_DENIED:${portalId}` });
        return res.status(403).json({
          success: false,
          message: `Access Denied: You are not authorized for the ${portalId} portal.`,
        });
      }
    }

    await clearLoginAttempts(SuperBaseWorker, worker);

    const token = jwt.sign(
      {
        id: worker._id,
        email: worker.companyEmail,
        role: 'STAFF',
        accountType: 'SUPER_BASE_WORKER',
        tokenVersion: worker.tokenVersion ?? 0,
        portalId: portalId || null,
        allowedPortals: worker.allowedPortals,
        hasAllAccess: worker.hasAllAccess,
      },
      process.env.JWT_SECRET,
      { expiresIn: '15m', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'STAFF_LOGIN', account: worker, role: 'STAFF', status: 'SUCCESS' });

    return res.status(200).json({
      success: true,
      message: 'Staff authentication successful.',
      token,
      user: {
        id: worker._id,
        fullName: worker.fullName,
        companyEmail: worker.companyEmail,
        allowedPortals: worker.allowedPortals,
        hasAllAccess: worker.hasAllAccess,
        accountStatus: worker.accountStatus,
        role: 'STAFF',
      },
    });
  } catch (error) {
    console.error('Staff Login Controller Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during staff authentication.',
    });
  }
};

export const logoutStaffWorker = async (req, res) => {
  await auditAuth(req, { action: 'STAFF_LOGOUT', account: req.user, role: 'STAFF', status: 'SUCCESS' });
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
};