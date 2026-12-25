import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Workforce } from '../../models/auth/Workforce.model.js';
import {
  isAccountLocked,
  recordFailedLogin,
  clearLoginAttempts,
  auditAuth,
} from '../../utils/authSecurity.js';

const normalizeTradeKey = (str = '') => {
  const s = str.toLowerCase();
  if (s.includes('plumb') || s.includes('pipe') || s.includes('water') || s.includes('leak')) return 'plumbing';
  if (s.includes('electr') || s.includes('light') || s.includes('breaker') || s.includes('wiring') || s.includes('power')) return 'electrical';
  if (s.includes('hvac') || s.includes('ac') || s.includes('air') || s.includes('cooling') || s.includes('appliance')) return 'hvac';
  if (s.includes('carpent') || s.includes('door') || s.includes('lock') || s.includes('wood') || s.includes('cabinet')) return 'carpentry';
  if (s.includes('sanit') || s.includes('clean') || s.includes('waste') || s.includes('sewage') || s.includes('pest')) return 'sanitation';
  return 'general';
};

// Register Field Workforce / Service Specialist (Pending until approved)
export const registerWorkforce = async (req, res) => {
  try {
    const { name, email, phone, password, serviceCategory, acceptTerms } = req.body || {};
    const normalizedEmail = String(email || '').toLowerCase().trim();

    if (!name || !normalizedEmail || !phone || !password || !serviceCategory) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    if (acceptTerms !== undefined && !acceptTerms) {
      return res.status(400).json({ message: 'You must accept the terms and conditions.' });
    }

    const existingWorker = await Workforce.findOne({ email: normalizedEmail });
    if (existingWorker) {
      return res.status(400).json({ message: 'A workforce account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(password), salt);
    const tradeKey = normalizeTradeKey(serviceCategory);

    const newWorker = await Workforce.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      password: hashedPassword,
      serviceCategory,
      tradeKey,
      trades: [{ tradeName: serviceCategory, tradeKey, status: 'Pending Verification' }],
      role: 'SERVICE',
      isVerified: false,
      status: 'Pending',
      tokenVersion: 0,
    });

    await auditAuth(req, { action: 'WORKFORCE_REGISTER', account: newWorker, role: 'SERVICE', status: 'SUCCESS' });

    return res.status(201).json({
      message: 'Registration received. Your specialist account is pending verification.',
      worker: {
        id: newWorker._id,
        name: newWorker.name,
        email: newWorker.email,
        phone: newWorker.phone,
        serviceCategory: newWorker.serviceCategory,
        tradeKey: newWorker.tradeKey,
        isVerified: newWorker.isVerified,
        status: newWorker.status,
        role: 'SERVICE',
      },
    });
  } catch (error) {
    console.error('registerWorkforce error:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// Login Field Workforce / Service Specialist
export const loginWorkforce = async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || '').toLowerCase().trim();
    const password = String(req.body?.password || '');

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const worker = await Workforce.findOne({ email: cleanEmail });
    if (!worker) {
      await auditAuth(req, { action: 'WORKFORCE_LOGIN', email: cleanEmail, role: 'SERVICE', status: 'FAILURE', reason: 'NOT_FOUND' });
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    if (isAccountLocked(worker)) {
      await auditAuth(req, { action: 'WORKFORCE_LOGIN', account: worker, role: 'SERVICE', status: 'FAILURE', reason: 'LOCKED' });
      return res.status(423).json({ message: 'Account temporarily locked after too many failed attempts. Try again later.' });
    }

    const status = (worker.status || '').toUpperCase();
    if (status === 'SUSPENDED' || status === 'FROZEN' || status === 'PENDING') {
      await auditAuth(req, { action: 'WORKFORCE_LOGIN', account: worker, role: 'SERVICE', status: 'FAILURE', reason: status });
      return res.status(403).json({
        message: status === 'PENDING'
          ? 'Your specialist account is pending verification.'
          : 'Your specialist account has been suspended. Contact AsaMaria Administration.',
      });
    }

    const isMatch = await bcrypt.compare(password, worker.password);
    if (!isMatch) {
      const { locked, remaining } = await recordFailedLogin(Workforce, worker);
      await auditAuth(req, { action: 'WORKFORCE_LOGIN', account: worker, role: 'SERVICE', status: 'FAILURE', reason: locked ? 'LOCKOUT_TRIGGERED' : 'BAD_PASSWORD' });
      return res.status(locked ? 423 : 400).json({
        message: locked
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : `Invalid credentials. ${remaining} attempt(s) left.`,
      });
    }

    await clearLoginAttempts(Workforce, worker);

    const token = jwt.sign(
      { id: worker._id, role: 'SERVICE', accountType: 'WORKFORCE', tokenVersion: worker.tokenVersion ?? 0 },
      process.env.JWT_SECRET,
      { expiresIn: '1h', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'WORKFORCE_LOGIN', account: worker, role: 'SERVICE', status: 'SUCCESS' });

    return res.status(200).json({
      message: 'Login successful.',
      token,
      worker: {
        id: worker._id,
        name: worker.name,
        email: worker.email,
        phone: worker.phone,
        serviceCategory: worker.serviceCategory,
        tradeKey: worker.tradeKey,
        isVerified: worker.isVerified,
        status: worker.status,
        role: 'SERVICE',
      },
    });
  } catch (error) {
    console.error('loginWorkforce error:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

export const logoutWorkforce = async (req, res) => {
  await auditAuth(req, { action: 'WORKFORCE_LOGOUT', account: req.user, role: 'SERVICE', status: 'SUCCESS' });
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
};