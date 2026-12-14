import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';

// Register Legal Counsel
export const registerLegal = async (req, res) => {
  try {
    const { name, email, phone, password, legalRollNumber, acceptTerms } = req.body;

    // Validate input fields
    if (!name || !email || !phone || !password || !legalRollNumber) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (acceptTerms !== undefined && !acceptTerms) {
      return res.status(400).json({ message: 'You must accept the terms and conditions.' });
    }

    // Check if legal counsel email already exists
    const existingEmail = await LegalCounsel.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ message: 'A legal counsel account with this email already exists.' });
    }

    // Check if SCN roll number already exists
    const existingRoll = await LegalCounsel.findOne({ legalRollNumber });
    if (existingRoll) {
      return res.status(400).json({ message: 'An account with this SCN Roll Number already exists.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new Legal Counsel document
    const newLegal = await LegalCounsel.create({
      name,
      email,
      phone,
      password: hashedPassword,
      legalRollNumber,
      role: 'LEGAL',
    });

    // Generate JWT token
    const token = jwt.sign(
      { id: newLegal._id, role: 'LEGAL' },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'Legal counsel registered successfully.',
      token,
      legal: {
        id: newLegal._id,
        name: newLegal.name,
        email: newLegal.email,
        phone: newLegal.phone,
        legalRollNumber: newLegal.legalRollNumber,
        role: 'LEGAL',
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

// Login Legal Counsel
export const loginLegal = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const legal = await LegalCounsel.findOne({ email });
    if (!legal) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, legal.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { id: legal._id, role: 'LEGAL' },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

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
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};