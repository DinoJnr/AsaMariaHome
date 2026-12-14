import bcrypt from 'bcryptjs';
import Agent from '../../models/auth/Agent.model.js';

// Get Agent Profile
export const getAgentProfile = async (req, res) => {
  try {
    const agentId = req.user?._id || req.user?.id;
    const agent = await Agent.findById(agentId).select('-password -transactionPin');

    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent not found in database' });
    }

    const fullAgent = await Agent.findById(agentId).select('transactionPin');
    const hasPin = Boolean(fullAgent?.transactionPin);

    return res.status(200).json({
      success: true,
      data: {
        ...agent.toObject(),
        hasPin
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update Agent Personal & Agency Details
export const updateAgentProfile = async (req, res) => {
  try {
    const { name, agencyName, agentLicenseNo, phone, officeAddress, bio } = req.body;
    const updates = {};

    if (name) updates.name = name;
    if (agencyName) updates.agencyName = agencyName;
    if (agentLicenseNo) updates.agentLicenseNo = agentLicenseNo;
    if (phone) updates.phone = phone;
    if (officeAddress) updates.officeAddress = officeAddress;
    if (bio) updates.bio = bio;

    if (req.file) {
      const b64 = Buffer.from(req.file.buffer).toString('base64');
      const mimeType = req.file.mimetype;
      updates.avatar = `data:${mimeType};base64,${b64}`;
    }

    const agentId = req.user?._id || req.user?.id;
    const updatedAgent = await Agent.findByIdAndUpdate(
      agentId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password -transactionPin');

    return res.status(200).json({
      success: true,
      message: 'Agent profile updated successfully',
      data: updatedAgent
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update Escrow Authorization PIN
export const updateAgentPin = async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      return res.status(400).json({ success: false, message: 'PIN must be exactly 4 numeric digits' });
    }

    const agentId = req.user?._id || req.user?.id;
    const agent = await Agent.findById(agentId);

    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent not found' });
    }

    const salt = await bcrypt.genSalt(10);
    agent.transactionPin = await bcrypt.hash(pin, salt);
    await agent.save();

    return res.status(200).json({ success: true, message: 'Authorization PIN updated successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Add Agency Settlement Bank Account
export const addAgentBankAccount = async (req, res) => {
  try {
    const { bankName, accountNumber, accountName } = req.body;
    const agentId = req.user?._id || req.user?.id;

    const agent = await Agent.findById(agentId);
    const isFirstAccount = (agent.bankAccounts || []).length === 0;

    if (!agent.bankAccounts) agent.bankAccounts = [];

    agent.bankAccounts.push({
      bankName,
      accountNumber,
      accountName,
      isPrimary: isFirstAccount
    });

    await agent.save();
    return res.status(201).json({ success: true, data: agent.bankAccounts });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Remove Agency Settlement Bank Account
export const removeAgentBankAccount = async (req, res) => {
  try {
    const { bankId } = req.params;
    const agentId = req.user?._id || req.user?.id;

    const agent = await Agent.findById(agentId);
    agent.bankAccounts = (agent.bankAccounts || []).filter(
      (acc) => acc._id.toString() !== bankId
    );

    await agent.save();
    return res.status(200).json({ success: true, data: agent.bankAccounts });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update Notification Preferences
export const updateAgentNotifications = async (req, res) => {
  try {
    const agentId = req.user?._id || req.user?.id;
    const agent = await Agent.findByIdAndUpdate(
      agentId,
      { $set: { notifications: req.body } },
      { new: true }
    ).select('-password -transactionPin');

    return res.status(200).json({ success: true, data: agent.notifications });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};