import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import {
  isAccountLocked,
  recordFailedLogin,
  clearLoginAttempts,
  auditAuth,
} from '../../utils/authSecurity.js';

// Register Legal Counsel (No token issued until approved by Admin)
export const registerLegal = async (req, res) => {
  try {
    const { name, email, phone, password, legalRollNumber, acceptTerms } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanRoll = String(legalRollNumber || '').trim();

    if (!name || !cleanEmail || !phone || !password || !cleanRoll) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    if (acceptTerms !== undefined && !acceptTerms) {
      return res.status(400).json({ message: 'You must accept the terms and conditions.' });
    }

    const existingEmail = await LegalCounsel.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(400).json({ message: 'A legal counsel account with this email already exists.' });
    }

    const existingRoll = await LegalCounsel.findOne({ legalRollNumber: cleanRoll });
    if (existingRoll) {
      return res.status(400).json({ message: 'An account with this SCN Roll Number already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(password), salt);

    const newLegal = await LegalCounsel.create({
      name: String(name).trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      password: hashedPassword,
      legalRollNumber: cleanRoll,
      role: 'LEGAL',
      status: 'Pending',
      isVerified: false,
      tokenVersion: 0,
    });

    await auditAuth(req, { action: 'LEGAL_REGISTER', account: newLegal, role: 'LEGAL', status: 'SUCCESS' });

    return res.status(201).json({
      message: 'Registration received. Your account is pending verification before you can sign in.',
      legal: {
        id: newLegal._id,
        name: newLegal.name,
        email: newLegal.email,
        phone: newLegal.phone,
        legalRollNumber: newLegal.legalRollNumber,
        status: newLegal.status,
        role: 'LEGAL',
      },
    });
  } catch (error) {
    console.error('registerLegal error:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// Login Legal Counsel
export const loginLegal = async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const legal = await LegalCounsel.findOne({ email: cleanEmail });
    if (!legal) {
      await auditAuth(req, { action: 'LEGAL_LOGIN', email: cleanEmail, role: 'LEGAL', status: 'FAILURE', reason: 'NOT_FOUND' });
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    if (isAccountLocked(legal)) {
      await auditAuth(req, { action: 'LEGAL_LOGIN', account: legal, role: 'LEGAL', status: 'FAILURE', reason: 'LOCKED' });
      return res.status(423).json({ message: 'Account temporarily locked after too many failed attempts. Try again later.' });
    }

    const status = (legal.status || 'Pending').toUpperCase();
    if (status !== 'ACTIVE') {
      await auditAuth(req, { action: 'LEGAL_LOGIN', account: legal, role: 'LEGAL', status: 'FAILURE', reason: status });
      return res.status(403).json({
        message: status === 'PENDING'
          ? 'Your legal counsel account is pending verification.'
          : `Account is ${status.toLowerCase()}. Access denied.`,
      });
    }

    const isMatch = await bcrypt.compare(password, legal.password);
    if (!isMatch) {
      const { locked, remaining } = await recordFailedLogin(LegalCounsel, legal);
      await auditAuth(req, { action: 'LEGAL_LOGIN', account: legal, role: 'LEGAL', status: 'FAILURE', reason: locked ? 'LOCKOUT_TRIGGERED' : 'BAD_PASSWORD' });
      return res.status(locked ? 423 : 400).json({
        message: locked
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : `Invalid credentials. ${remaining} attempt(s) left.`,
      });
    }

    await clearLoginAttempts(LegalCounsel, legal);

    const token = jwt.sign(
      { id: legal._id, role: 'LEGAL', accountType: 'LEGAL', tokenVersion: legal.tokenVersion ?? 0 },
      process.env.JWT_SECRET,
      { expiresIn: '1h', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'LEGAL_LOGIN', account: legal, role: 'LEGAL', status: 'SUCCESS' });

    return res.status(200).json({
      message: 'Login successful.',
      token,
      legal: {
        id: legal._id,
        name: legal.name,
        email: legal.email,
        phone: legal.phone,
        legalRollNumber: legal.legalRollNumber,
        role: 'LEGAL',
      },
    });
  } catch (error) {
    console.error('loginLegal error:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

export const logoutLegal = async (req, res) => {
  await auditAuth(req, { action: 'LEGAL_LOGOUT', account: req.user, role: 'LEGAL', status: 'SUCCESS' });
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
};