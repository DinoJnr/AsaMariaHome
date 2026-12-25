import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Agent from '../../models/auth/Agent.model.js';
import {
  isAccountLocked,
  recordFailedLogin,
  clearLoginAttempts,
  auditAuth,
} from '../../utils/authSecurity.js';

// Register Agent / Developer
export const registerAgent = async (req, res) => {
  try {
    const { name, email, phone, password, acceptTerms } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!name || !cleanEmail || !phone || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    if (!acceptTerms) {
      return res.status(400).json({ message: 'You must accept the terms and conditions.' });
    }

    const existingAgent = await Agent.findOne({ email: cleanEmail });
    if (existingAgent) {
      return res.status(400).json({ message: 'An agent account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(password), salt);

    const newAgent = await Agent.create({
      name: String(name).trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      password: hashedPassword,
      acceptTerms: Boolean(acceptTerms),
      role: 'AGENT',
      status: 'ACTIVE',
      tokenVersion: 0,
    });

    const token = jwt.sign(
      { id: newAgent._id, role: 'AGENT', accountType: 'AGENT', tokenVersion: newAgent.tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: '1h', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'AGENT_REGISTER', account: newAgent, role: 'AGENT', status: 'SUCCESS' });

    return res.status(201).json({
      message: 'Agent registered successfully.',
      token,
      agent: {
        id: newAgent._id,
        name: newAgent.name,
        email: newAgent.email,
        phone: newAgent.phone,
        role: 'AGENT',
      },
    });
  } catch (error) {
    console.error('registerAgent error:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// Login Agent / Developer
export const loginAgent = async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const agent = await Agent.findOne({ email: cleanEmail });
    if (!agent) {
      await auditAuth(req, { action: 'AGENT_LOGIN', email: cleanEmail, role: 'AGENT', status: 'FAILURE', reason: 'NOT_FOUND' });
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    if (isAccountLocked(agent)) {
      await auditAuth(req, { action: 'AGENT_LOGIN', account: agent, role: 'AGENT', status: 'FAILURE', reason: 'LOCKED' });
      return res.status(423).json({ message: 'Account temporarily locked after too many failed attempts. Try again later.' });
    }

    if ((agent.status || 'ACTIVE').toUpperCase() !== 'ACTIVE') {
      await auditAuth(req, { action: 'AGENT_LOGIN', account: agent, role: 'AGENT', status: 'FAILURE', reason: agent.status });
      return res.status(403).json({ message: `Account is ${agent.status.toLowerCase()}. Access denied.` });
    }

    const isMatch = await bcrypt.compare(password, agent.password);
    if (!isMatch) {
      const { locked, remaining } = await recordFailedLogin(Agent, agent);
      await auditAuth(req, { action: 'AGENT_LOGIN', account: agent, role: 'AGENT', status: 'FAILURE', reason: locked ? 'LOCKOUT_TRIGGERED' : 'BAD_PASSWORD' });
      return res.status(locked ? 423 : 400).json({
        message: locked
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : `Invalid credentials. ${remaining} attempt(s) left.`,
      });
    }

    await clearLoginAttempts(Agent, agent);

    const token = jwt.sign(
      { id: agent._id, role: agent.role || 'AGENT', accountType: 'AGENT', tokenVersion: agent.tokenVersion ?? 0 },
      process.env.JWT_SECRET,
      { expiresIn: '1h', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'AGENT_LOGIN', account: agent, role: agent.role || 'AGENT', status: 'SUCCESS' });

    return res.status(200).json({
      message: 'Login successful.',
      token,
      agent: {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        role: agent.role || 'AGENT',
      },
    });
  } catch (error) {
    console.error('loginAgent error:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// POST /agentauth/logout
export const logoutAgent = async (req, res) => {
  await auditAuth(req, { action: 'AGENT_LOGOUT', account: req.user, role: 'AGENT', status: 'SUCCESS' });
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
};