import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ConstructionPartner } from '../../models/construction/ConstructionPartner.model.js';
import { PartnerFinanceWallet, FinancePayoutRequest } from '../../models/finance/FinanceLedger.model.js';

/**
 * Register Construction Partnered Firm
 * Endpoint: POST /construction-partner/register
 */
export const registerConstructionPartner = async (req, res) => {
  try {
    const { companyName, contactPerson, email, phone, regNumber, password } = req.body || {};

    if (!companyName || !contactPerson || !email || !phone || !regNumber || !password) {
      return res.status(400).json({ success: false, message: 'All registration fields are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();

    const existingPartner = await ConstructionPartner.findOne({
      $or: [{ email: cleanEmail }, { regNumber: regNumber.trim() }],
    });

    if (existingPartner) {
      return res.status(400).json({
        success: false,
        message: 'A construction partnered firm with this email or CAC Registration Number already exists.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newPartner = await ConstructionPartner.create({
      companyName,
      contactPerson,
      email: cleanEmail,
      phone,
      regNumber: regNumber.trim(),
      password: hashedPassword,
      status: 'ACTIVE',
    });

    const token = jwt.sign(
      {
        id: newPartner._id,
        email: newPartner.email,
        role: 'CONSTRUCTION_PARTNER',
        accountType: 'CONSTRUCTION',
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(201).json({
      success: true,
      message: 'Construction partnered firm registered successfully!',
      token,
      partner: {
        id: newPartner._id,
        companyName: newPartner.companyName,
        contactPerson: newPartner.contactPerson,
        email: newPartner.email,
        phone: newPartner.phone,
        regNumber: newPartner.regNumber,
        role: newPartner.role,
        status: newPartner.status,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error during construction partner registration.',
      error: error.message,
    });
  }
};

/**
 * Login Construction Partnered Firm
 * Endpoint: POST /construction-partner/login
 */
export const loginConstructionPartner = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = (email || '').toLowerCase().trim();

    if (!cleanEmail || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const partner = await ConstructionPartner.findOne({ email: cleanEmail });
    if (!partner) {
      return res.status(400).json({ success: false, message: 'Invalid partner firm credentials.' });
    }

    if (partner.status === 'SUSPENDED') {
      return res.status(403).json({ success: false, message: 'Partner firm account suspended. Contact AsaMaria Admin.' });
    }

    const isMatch = await bcrypt.compare(password, partner.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid partner firm credentials.' });
    }

    const token = jwt.sign(
      {
        id: partner._id,
        email: partner.email,
        role: 'CONSTRUCTION_PARTNER',
        accountType: 'CONSTRUCTION',
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      success: true,
      message: 'Construction partner authentication successful.',
      token,
      user: {
        id: partner._id,
        name: partner.companyName,
        email: partner.email,
        contactPerson: partner.contactPerson,
        role: 'Construction Partnered Firm',
        status: partner.status,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error during partner authentication.',
      error: error.message,
    });
  }
};

/**
 * Get Corporate Bank Payout Settings
 * Endpoint: GET /construction-partner/bank-settings
 */
export const getConstructionBankSettings = async (req, res) => {
  try {
    const partnerId = req.user?._id || req.user?.id;
    const partner = await ConstructionPartner.findById(partnerId).select('-password');
    if (!partner) {
      return res.status(404).json({ success: false, message: 'Construction partner not found.' });
    }

    return res.status(200).json({
      success: true,
      bankDetails: {
        bankName: partner.bankName || '',
        accountName: partner.accountName || partner.companyName || '',
        accountNumber: partner.accountNumber || '',
        sortCode: partner.sortCode || '',
        bvnStatus: partner.accountNumber ? 'VERIFIED' : 'NOT_SET',
        verificationDate: partner.bankVerifiedAt
          ? partner.bankVerifiedAt.toISOString().split('T')[0]
          : null,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Save / Update Corporate Bank Payout Settings
 * Endpoint: PUT /construction-partner/bank-settings
 */
export const updateConstructionBankSettings = async (req, res) => {
  try {
    const partnerId = req.user?._id || req.user?.id;
    const { bankName, accountName, accountNumber, sortCode } = req.body || {};

    if (!bankName || !accountName || !accountNumber) {
      return res.status(400).json({
        success: false,
        message: 'Bank name, corporate account name, and NUBAN account number are required.',
      });
    }

    const partner = await ConstructionPartner.findByIdAndUpdate(
      partnerId,
      {
        $set: {
          bankName: bankName.trim(),
          accountName: accountName.trim(),
          accountNumber: accountNumber.trim(),
          sortCode: (sortCode || '').trim(),
          bankVerifiedAt: new Date(),
        },
      },
      { new: true }
    ).select('-password');

    if (!partner) {
      return res.status(404).json({ success: false, message: 'Construction partner not found.' });
    }

    // Sync bank account immediately to PartnerFinanceWallet
    await PartnerFinanceWallet.findOneAndUpdate(
      { partnerId: partner._id },
      {
        $setOnInsert: { partnerModel: 'ConstructionPartner' },
        $set: {
          bankName: partner.bankName,
          accountNumber: partner.accountNumber,
          accountName: partner.accountName,
        },
      },
      { upsert: true }
    );

    // Update any pending FinancePayoutRequest records so Finance sees the latest bank details
    await FinancePayoutRequest.updateMany(
      {
        beneficiaryId: partner._id,
        streamId: 'construction-fee',
        stage: { $in: ['INITIATED', 'IN_PROGRESS'] },
      },
      {
        $set: {
          bankName: partner.bankName,
          accountNumber: partner.accountNumber,
          accountDetails: `${partner.bankName} ••• ${partner.accountNumber.slice(-4)} (${partner.accountName})`,
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Corporate bank payout details saved and synced with Finance.',
      bankDetails: {
        bankName: partner.bankName,
        accountName: partner.accountName,
        accountNumber: partner.accountNumber,
        sortCode: partner.sortCode,
        bvnStatus: 'VERIFIED',
        verificationDate: partner.bankVerifiedAt.toISOString().split('T')[0],
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};