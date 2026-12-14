import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Workforce } from '../../models/auth/Workforce.model.js';

const normalizeTradeKey = (str = '') => {
  const s = str.toLowerCase();
  if (s.includes('plumb') || s.includes('pipe') || s.includes('water') || s.includes('leak')) return 'plumbing';
  if (s.includes('electr') || s.includes('light') || s.includes('breaker') || s.includes('wiring') || s.includes('power')) return 'electrical';
  if (s.includes('hvac') || s.includes('ac') || s.includes('air') || s.includes('cooling') || s.includes('appliance')) return 'hvac';
  if (s.includes('carpent') || s.includes('door') || s.includes('lock') || s.includes('wood') || s.includes('cabinet')) return 'carpentry';
  if (s.includes('sanit') || s.includes('clean') || s.includes('waste') || s.includes('sewage') || s.includes('pest')) return 'sanitation';
  return 'general';
};

// Register Field Workforce / Service Specialist
export const registerWorkforce = async (req, res) => {
  try {
    const { name, email, phone, password, serviceCategory, acceptTerms } = req.body;

    if (!name || !email || !phone || !password || !serviceCategory) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (acceptTerms !== undefined && !acceptTerms) {
      return res.status(400).json({ message: 'You must accept the terms and conditions.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingWorker = await Workforce.findOne({ email: normalizedEmail });
    if (existingWorker) {
      return res.status(400).json({ message: 'A workforce account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const tradeKey = normalizeTradeKey(serviceCategory);

    const newWorker = await Workforce.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password: hashedPassword,
      serviceCategory,
      tradeKey,
      trades: [
        {
          tradeName: serviceCategory,
          tradeKey,
          status: 'Pending Verification',
        },
      ],
      role: 'SERVICE',
      isVerified: false,
      status: 'Active',
    });

    const token = jwt.sign(
      { id: newWorker._id, role: 'SERVICE' },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'Workforce specialist registered successfully.',
      token,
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
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

// Login Field Workforce / Service Specialist
export const loginWorkforce = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const worker = await Workforce.findOne({ email: email.toLowerCase().trim() });
    if (!worker) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, worker.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    if ((worker.status || '').toUpperCase() === 'SUSPENDED') {
      return res.status(403).json({
        message: 'Your specialist account has been suspended. Contact AsaMaria Administration.',
      });
    }

    const token = jwt.sign(
      { id: worker._id, role: 'SERVICE' },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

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
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};