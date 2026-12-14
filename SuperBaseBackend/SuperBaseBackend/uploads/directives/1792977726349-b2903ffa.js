import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Agent from '../../models/auth/Agent.model.js';

// Register Agent / Developer
export const registerAgent = async (req, res) => {
  try {
    const { name, email, phone, password, acceptTerms } = req.body;

    // Validate input fields
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (!acceptTerms) {
      return res.status(400).json({ message: 'You must accept the terms and conditions.' });
    }

    // Check if agent already exists
    const existingAgent = await Agent.findOne({ email });
    if (existingAgent) {
      return res.status(400).json({ message: 'An agent account with this email already exists.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new Agent
    const newAgent = await Agent.create({
      name,
      email,
      phone,
      password: hashedPassword,
      acceptTerms,
    });

    // Generate JWT token
    const token = jwt.sign(
      { id: newAgent._id, role: 'AGENT' },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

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
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

// Login Agent / Developer
export const loginAgent = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const agent = await Agent.findOne({ email });
    if (!agent) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, agent.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { id: agent._id, role: 'AGENT' },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      message: 'Login successful.',
      token,
      agent: {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        role: 'AGENT',
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};