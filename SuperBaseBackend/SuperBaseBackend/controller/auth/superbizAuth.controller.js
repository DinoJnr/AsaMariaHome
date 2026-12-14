import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { SuperBizAdmin } from '../../models/auth/SuperBizAdmin.model.js';

// Verify Master Secret Key at System Gate
// POST /superbiz/gate-auth
export const authenticateGateway = async (req, res) => {
  const { masterPasscode } = req.body;
  const validPasscode = process.env.MASTER_PASSCODE || 'SUPERBIZ2026';

  if (masterPasscode !== validPasscode) {
    return res.status(401).json({ success: false, message: 'Invalid Master Passcode.' });
  }

  // Issue administrative token with an ID payload so protect middleware validates it cleanly
  const token = jwt.sign(
    { id: 'system_gate_master', role: 'SUPER_ADMIN' },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: '1d' }
  );

  res.json({
    success: true,
    message: 'Master Passcode Authenticated',
    token,
  });
};

// Register SuperBiz Admin
export const registerSuperBizAdmin = async (req, res) => {
  try {
    const { fullName, email, password, role } = req.body || {};

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const existingAdmin = await SuperBizAdmin.findOne({ email: email.toLowerCase().trim() });
    if (existingAdmin) {
      return res.status(400).json({ message: 'An administrative account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newAdmin = await SuperBizAdmin.create({
      fullName,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: role || 'SUB_ADMIN',
      status: 'ACTIVE',
    });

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
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

// Login SuperBiz Admin
export const loginSuperBizAdmin = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const admin = await SuperBizAdmin.findOne({ email: email.toLowerCase().trim() });
    if (!admin) {
      return res.status(400).json({ message: 'Invalid administrative credentials.' });
    }

    if (admin.status === 'SUSPENDED') {
      return res.status(403).json({ message: 'Account suspended. Contact primary Super Admin.' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid administrative credentials.' });
    }

    const token = jwt.sign(
      { id: admin._id, role: admin.role },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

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
    return res.status(500).json({ message: 'Server error during authentication.', error: error.message });
  }
};

// Get Logged-in Admin Profile
export const getAdminProfile = async (req, res) => {
  try {
    const adminId = req.user?._id || req.user?.id;
    if (!adminId) {
      return res.status(401).json({ message: 'User context not found in request.' });
    }

    const admin = await SuperBizAdmin.findById(adminId).select('-password');
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }
    return res.status(200).json(admin);
  } catch (error) {
    return res.status(500).json({ message: 'Server error retrieving profile.', error: error.message });
  }
};

// Update Profile Info (Full Name, Phone, Designation)
export const updateAdminProfile = async (req, res) => {
  try {
    const adminId = req.user?._id || req.user?.id;
    const { fullName, phone, designation } = req.body || {};

    const admin = await SuperBizAdmin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }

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
  } catch (error) {
    return res.status(500).json({ message: 'Server error updating profile.', error: error.message });
  }
};

// Update Admin Password
export const updateAdminPassword = async (req, res) => {
  try {
    const adminId = req.user?._id || req.user?.id;
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required.' });
    }

    const admin = await SuperBizAdmin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    const salt = await bcrypt.genSalt(10);
    admin.password = await bcrypt.hash(newPassword, salt);
    await admin.save();

    return res.status(200).json({ message: 'Password updated successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error updating password.', error: error.message });
  }
};

// Get All Admins
export const getAllAdmins = async (req, res) => {
  try {
    const admins = await SuperBizAdmin.find().select('-password').sort({ createdAt: -1 });
    return res.status(200).json(admins);
  } catch (error) {
    return res.status(500).json({ message: 'Server error listing admins.', error: error.message });
  }
};

// Toggle Admin Status
export const toggleAdminStatus = async (req, res) => {
  try {
    const admin = await SuperBizAdmin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }

    admin.status = admin.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    await admin.save();

    return res.status(200).json({
      message: `Account status updated to ${admin.status}`,
      admin: {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role,
        status: admin.status,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error toggling status.', error: error.message });
  }
};

// Delete Admin
export const deleteAdmin = async (req, res) => {
  try {
    const admin = await SuperBizAdmin.findByIdAndDelete(req.params.id);
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }
    return res.status(200).json({ message: 'Admin account permanently deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error deleting admin.', error: error.message });
  }
};