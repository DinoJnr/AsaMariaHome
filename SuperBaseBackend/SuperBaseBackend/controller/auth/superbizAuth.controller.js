import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { SuperBizAdmin } from '../../models/auth/SuperBizAdmin.model.js';
import {
  isAccountLocked,
  recordFailedLogin,
  clearLoginAttempts,
  auditAuth,
} from '../../utils/authSecurity.js';

const safeEqual = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

// POST /superbiz/gate-auth (Bootstrap only — set DISABLE_MASTER_GATE=true once named admins exist)
export const authenticateGateway = async (req, res) => {
  if (process.env.DISABLE_MASTER_GATE === 'true') {
    return res.status(403).json({
      success: false,
      message: 'Master passcode gateway is disabled. Sign in with a named admin account.',
    });
  }

  const { masterPasscode } = req.body || {};
  const validPasscode = process.env.MASTER_PASSCODE;
  const secret = process.env.JWT_SECRET;

  if (!validPasscode || !secret) {
    return res.status(500).json({ success: false, message: 'Server is not configured.' });
  }

  if (!masterPasscode || !safeEqual(masterPasscode, validPasscode)) {
    await auditAuth(req, { action: 'MASTER_GATE_LOGIN', role: 'ANONYMOUS', status: 'FAILURE', reason: 'BAD_PASSCODE' });
    return res.status(401).json({ success: false, message: 'Invalid Master Passcode.' });
  }

  const token = jwt.sign(
    { id: 'system_gate_master', role: 'SUPER_ADMIN', gateVerified: true },
    secret,
    { expiresIn: '15m', algorithm: 'HS256' }
  );

  await auditAuth(req, { action: 'MASTER_GATE_LOGIN', role: 'SUPER_ADMIN', status: 'SUCCESS' });

  return res.json({ success: true, message: 'Master Passcode Authenticated', token });
};

// POST /superbiz/register
export const registerSuperBizAdmin = async (req, res) => {
  try {
    const { fullName, email, password, role } = req.body || {};
    const cleanEmail = String(email || '').toLowerCase().trim();

    if (!fullName || !cleanEmail || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const allowedRoles = ['SUPER_ADMIN', 'SUB_ADMIN'];
    const assignedRole = allowedRoles.includes((role || '').toUpperCase())
      ? role.toUpperCase()
      : 'SUB_ADMIN';

    const existingAdmin = await SuperBizAdmin.findOne({ email: cleanEmail });
    if (existingAdmin) {
      return res.status(400).json({ message: 'An administrative account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(password), salt);

    const newAdmin = await SuperBizAdmin.create({
      fullName: String(fullName).trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: assignedRole,
      status: 'ACTIVE',
      tokenVersion: 0,
    });

    await auditAuth(req, { action: 'ADMIN_CREATED', account: req.user, role: req.user?.role || 'SUPER_ADMIN', status: 'SUCCESS', reason: `TARGET:${newAdmin.email}` });

    return res.status(201).json({
      message: `Account for ${fullName} created successfully!`,
      admin: {
        id: newAdmin._id,
        fullName: newAdmin.fullName,
        email: newAdmin.email,
        role: newAdmin.role,
        status: newAdmin.status,
        createdAt: newAdmin.createdAt,
      },
    });
  } catch (error) {
    console.error('registerSuperBizAdmin error:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// POST /superbiz/login
export const loginSuperBizAdmin = async (req, res) => {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: 'Server authentication misconfiguration.' });
    }

    const cleanEmail = String(req.body?.email || '').toLowerCase().trim();
    const password = String(req.body?.password || '');

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const admin = await SuperBizAdmin.findOne({ email: cleanEmail });
    if (!admin) {
      await auditAuth(req, { action: 'ADMIN_LOGIN', email: cleanEmail, role: 'ADMIN', status: 'FAILURE', reason: 'NOT_FOUND' });
      return res.status(400).json({ message: 'Invalid administrative credentials.' });
    }

    if (isAccountLocked(admin)) {
      await auditAuth(req, { action: 'ADMIN_LOGIN', account: admin, role: admin.role, status: 'FAILURE', reason: 'LOCKED' });
      return res.status(423).json({ message: 'Account temporarily locked after too many failed attempts. Try again later.' });
    }

    if (admin.status === 'SUSPENDED') {
      await auditAuth(req, { action: 'ADMIN_LOGIN', account: admin, role: admin.role, status: 'FAILURE', reason: 'SUSPENDED' });
      return res.status(403).json({ message: 'Account suspended. Contact primary Super Admin.' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      const { locked, remaining } = await recordFailedLogin(SuperBizAdmin, admin);
      await auditAuth(req, { action: 'ADMIN_LOGIN', account: admin, role: admin.role, status: 'FAILURE', reason: locked ? 'LOCKOUT_TRIGGERED' : 'BAD_PASSWORD' });
      return res.status(locked ? 423 : 400).json({
        message: locked
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : `Invalid administrative credentials. ${remaining} attempt(s) left.`,
      });
    }

    await clearLoginAttempts(SuperBizAdmin, admin);

    const token = jwt.sign(
      { id: admin._id, role: admin.role, accountType: 'SUPER_BIZ_ADMIN', tokenVersion: admin.tokenVersion ?? 0 },
      secret,
      { expiresIn: '15m', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'ADMIN_LOGIN', account: admin, role: admin.role, status: 'SUCCESS' });

    return res.status(200).json({
      message: 'Login successful.',
      token,
      admin: {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        phone: admin.phone || '',
        designation: admin.designation || '',
        role: admin.role,
        status: admin.status,
      },
    });
  } catch (error) {
    console.error('SuperBiz Login Error:', error);
    return res.status(500).json({ message: 'Server error during authentication.' });
  }
};

export const logoutSuperBizAdmin = async (req, res) => {
  await auditAuth(req, { action: 'ADMIN_LOGOUT', account: req.user, role: req.user?.role, status: 'SUCCESS' });
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
};

export const getAdminProfile = async (req, res) => {
  try {
    const adminId = req.user?._id || req.user?.id;
    if (!adminId) return res.status(401).json({ message: 'User context not found in request.' });
    const admin = await SuperBizAdmin.findById(adminId).select('-password');
    if (!admin) return res.status(404).json({ message: 'Admin account not found.' });
    return res.status(200).json(admin);
  } catch {
    return res.status(500).json({ message: 'Server error retrieving profile.' });
  }
};

export const updateAdminProfile = async (req, res) => {
  try {
    const adminId = req.user?._id || req.user?.id;
    const { fullName, phone, designation } = req.body || {};
    const admin = await SuperBizAdmin.findById(adminId);
    if (!admin) return res.status(404).json({ message: 'Admin account not found.' });
    if (fullName) admin.fullName = fullName;
    if (phone !== undefined) admin.phone = phone;
    if (designation !== undefined) admin.designation = designation;
    await admin.save();
    return res.status(200).json({
      message: 'Profile details updated successfully.',
      admin: {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        phone: admin.phone,
        designation: admin.designation,
        role: admin.role,
        status: admin.status,
      },
    });
  } catch {
    return res.status(500).json({ message: 'Server error updating profile.' });
  }
};

export const updateAdminPassword = async (req, res) => {
  try {
    const adminId = req.user?._id || req.user?.id;
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required.' });
    }
    const admin = await SuperBizAdmin.findById(adminId);
    if (!admin) return res.status(404).json({ message: 'Admin account not found.' });
    const isMatch = await bcrypt.compare(String(currentPassword), admin.password);
    if (!isMatch) return res.status(400).json({ message: 'Current password is incorrect.' });
    admin.password = await bcrypt.hash(String(newPassword), 10);
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    await admin.save();
    await auditAuth(req, { action: 'ADMIN_PASSWORD_CHANGE', account: admin, role: admin.role, status: 'SUCCESS' });
    return res.status(200).json({ message: 'Password updated successfully.' });
  } catch {
    return res.status(500).json({ message: 'Server error updating password.' });
  }
};

export const getAllAdmins = async (req, res) => {
  try {
    const admins = await SuperBizAdmin.find().select('-password').sort({ createdAt: -1 });
    return res.status(200).json(admins);
  } catch {
    return res.status(500).json({ message: 'Server error listing admins.' });
  }
};

export const toggleAdminStatus = async (req, res) => {
  try {
    const admin = await SuperBizAdmin.findById(req.params.id);
    if (!admin) return res.status(404).json({ message: 'Admin account not found.' });
    admin.status = admin.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    await admin.save();
    await auditAuth(req, { action: 'ADMIN_STATUS_CHANGE', account: req.user, role: req.user?.role, status: 'SUCCESS', reason: `${admin.email}:${admin.status}` });
    return res.status(200).json({
      message: `Account status updated to ${admin.status}`,
      admin: { id: admin._id, fullName: admin.fullName, email: admin.email, role: admin.role, status: admin.status },
    });
  } catch {
    return res.status(500).json({ message: 'Server error toggling status.' });
  }
};

export const deleteAdmin = async (req, res) => {
  try {
    const admin = await SuperBizAdmin.findByIdAndDelete(req.params.id);
    if (!admin) return res.status(404).json({ message: 'Admin account not found.' });
    await auditAuth(req, { action: 'ADMIN_DELETED', account: req.user, role: req.user?.role, status: 'SUCCESS', reason: admin.email });
    return res.status(200).json({ message: 'Admin account permanently deleted.' });
  } catch {
    return res.status(500).json({ message: 'Server error deleting admin.' });
  }
};