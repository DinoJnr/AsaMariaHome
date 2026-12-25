import User from '../../models/auth/User.model.js';

// GET /superbase/users - Fetch all registered users for SuperBase Dashboard & Directory
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select('-password -transactionPin')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      user: users,
      users,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PATCH /superbase/users/:userId - Admin update profile or account status
export const adminUpdateUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { name, email, phone, address, bio, accountStatus, status } = req.body || {};
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;
    if (bio !== undefined) updates.bio = bio;

    const nextStatus = status ?? accountStatus;
    if (nextStatus !== undefined) {
      updates.status = String(nextStatus).toUpperCase();
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password -transactionPin');

    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('adminUpdateUser error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update user.' });
  }
};

// DELETE /superbase/users/:userId - Admin delete user
export const adminDeleteUser = async (req, res) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.userId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.status(200).json({ success: true, message: 'User deleted' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};