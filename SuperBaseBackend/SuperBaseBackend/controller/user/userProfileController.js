import bcrypt from 'bcryptjs';
import { verifyTransactionPin, pinErrorResponse } from '../../utils/verifyTransactionPin.js';
import User from '../../models/auth/User.model.js';

// Get User Profile
export const getUserProfile = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    // Keep excluding transactionPin so the hash stays secure
    const user = await User.findById(userId).select('-password -transactionPin');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found in database' });
    }

    // Check if transactionPin exists in the raw document
    const fullUser = await User.findById(userId).select('transactionPin');
    const hasPin = Boolean(fullUser?.transactionPin);

    return res.status(200).json({ 
      success: true, 
      data: {
        ...user.toObject(),
        hasPin // Returns true or false
      } 
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
// Update Personal Details & Profile Photo
export const updateProfile = async (req, res) => {
  try {
    const { name, phone, address, bio } = req.body;
    const updates = {};

    if (name) updates.name = name;
    const newPhone = phone ? String(phone).trim() : '';
    if (newPhone) {
      const current = await User.findById(req.user?._id || req.user?.id).select('phone');
      if (newPhone !== current?.phone) {
        await verifyTransactionPin(User, req.user?._id || req.user?.id, req.body.pin);
        updates.phone = newPhone;
      }
    }
    if (address) updates.address = address;
    if (bio) updates.bio = bio;

    // Convert Buffer to Base64 image string
    if (req.file) {
      const b64 = Buffer.from(req.file.buffer).toString('base64');
      const mimeType = req.file.mimetype;
      updates.avatar = `data:${mimeType};base64,${b64}`;
    }

    const userId = req.user?._id || req.user?.id;
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password -transactionPin');

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    return pinErrorResponse(res, error);
  }
};
// Update Transaction PIN (Hashed with bcrypt)
export const updateTransactionPin = async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      return res.status(400).json({ success: false, message: 'PIN must be exactly 4 numeric digits' });
    }

    const userId = req.user?._id || req.user?.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Changing an existing PIN needs the current one
    if (user.transactionPin) {
      try {
        await verifyTransactionPin(User, userId, req.body.currentPin);
      } catch (error) {
        return pinErrorResponse(res, error);
      }
    }

    // Generate salt and hash the PIN
    const salt = await bcrypt.genSalt(10);
    user.transactionPin = await bcrypt.hash(pin, salt);

    await user.save();

    return res.status(200).json({ success: true, message: 'Transaction PIN updated successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Add Settlement Bank Account
export const addBankAccount = async (req, res) => {
  try {
    const { bankName, accountNumber, accountName } = req.body;
    const userId = req.user?._id || req.user?.id;

    if (!bankName?.trim() || !accountName?.trim() || !/^\d{10}$/.test(String(accountNumber || '').trim())) {
      return res.status(400).json({ success: false, message: 'Enter the bank name, account name and a 10-digit account number.' });
    }
    try {
      await verifyTransactionPin(User, userId, req.body?.pin);
    } catch (error) {
      return pinErrorResponse(res, error);
    }

    const user = await User.findById(userId);
    const isFirstAccount = user.bankAccounts.length === 0;

    user.bankAccounts.push({
      bankName,
      accountNumber,
      accountName,
      isPrimary: isFirstAccount,
    });

    await user.save();
    return res.status(201).json({ success: true, data: user.bankAccounts });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Remove Settlement Bank Account
export const removeBankAccount = async (req, res) => {
  try {
    const { bankId } = req.params;
    const userId = req.user?._id || req.user?.id;

    const user = await User.findById(userId);
    user.bankAccounts = user.bankAccounts.filter(
      (acc) => acc._id.toString() !== bankId
    );

    await user.save();
    return res.status(200).json({ success: true, data: user.bankAccounts });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update Notification Preferences
export const updateNotifications = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { notifications: req.body } },
      { new: true }
    ).select('-password -transactionPin');

    return res.status(200).json({ success: true, data: user.notifications });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};