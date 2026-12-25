import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../../models/auth/User.model.js';
import {
  isAccountLocked,
  recordFailedLogin,
  clearLoginAttempts,
  auditAuth,
} from '../../utils/authSecurity.js';

// Register Buyer / Tenant
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, acceptTerms } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!name || !cleanEmail || !phone || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    if (!acceptTerms) {
      return res.status(400).json({ message: 'You must accept the terms and conditions.' });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(password), salt);

    const newUser = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      password: hashedPassword,
      acceptTerms: Boolean(acceptTerms),
      role: 'USER',
      status: 'ACTIVE',
      tokenVersion: 0,
    });

    const token = jwt.sign(
      { id: newUser._id, role: 'USER', accountType: 'USER', tokenVersion: newUser.tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: '1h', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'USER_REGISTER', account: newUser, role: 'USER', status: 'SUCCESS' });

    return res.status(201).json({
      message: 'User registered successfully.',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: 'USER',
      },
    });
  } catch (error) {
    console.error('registerUser error:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// Login Buyer / Tenant
export const loginUser = async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      await auditAuth(req, { action: 'USER_LOGIN', email: cleanEmail, role: 'USER', status: 'FAILURE', reason: 'NOT_FOUND' });
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    if (isAccountLocked(user)) {
      await auditAuth(req, { action: 'USER_LOGIN', account: user, role: 'USER', status: 'FAILURE', reason: 'LOCKED' });
      return res.status(423).json({ message: 'Account temporarily locked after too many failed attempts. Try again later.' });
    }

    if ((user.status || 'ACTIVE').toUpperCase() !== 'ACTIVE') {
      await auditAuth(req, { action: 'USER_LOGIN', account: user, role: 'USER', status: 'FAILURE', reason: user.status });
      return res.status(403).json({ message: `Account is ${user.status.toLowerCase()}. Access denied.` });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const { locked, remaining } = await recordFailedLogin(User, user);
      await auditAuth(req, { action: 'USER_LOGIN', account: user, role: 'USER', status: 'FAILURE', reason: locked ? 'LOCKOUT_TRIGGERED' : 'BAD_PASSWORD' });
      return res.status(locked ? 423 : 400).json({
        message: locked
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : `Invalid credentials. ${remaining} attempt(s) left.`,
      });
    }

    await clearLoginAttempts(User, user);

    const token = jwt.sign(
      { id: user._id, role: 'USER', accountType: 'USER', tokenVersion: user.tokenVersion ?? 0 },
      process.env.JWT_SECRET,
      { expiresIn: '1h', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'USER_LOGIN', account: user, role: 'USER', status: 'SUCCESS' });

    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: 'USER',
      },
    });
  } catch (error) {
    console.error('loginUser error:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// POST /userauth/logout
export const logoutUser = async (req, res) => {
  await auditAuth(req, { action: 'USER_LOGOUT', account: req.user, role: 'USER', status: 'SUCCESS' });
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
};