import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ConstructionPartner } from '../../models/construction/ConstructionPartner.model.js';
import { PartnerFinanceWallet, FinancePayoutRequest } from '../../models/finance/FinanceLedger.model.js';
import {
  isAccountLocked,
  recordFailedLogin,
  clearLoginAttempts,
  auditAuth,
} from '../../utils/authSecurity.js';

export const registerConstructionPartner = async (req, res) => {
  try {
    const { companyName, contactPerson, email, phone, regNumber, password } = req.body || {};
    const cleanEmail = String(email || '').toLowerCase().trim();
    const cleanReg = String(regNumber || '').trim();

    if (!companyName || !contactPerson || !cleanEmail || !phone || !cleanReg || !password) {
      return res.status(400).json({ success: false, message: 'All registration fields are required.' });
    }

    const existingPartner = await ConstructionPartner.findOne({
      $or: [{ email: cleanEmail }, { regNumber: cleanReg }],
    });
    if (existingPartner) {
      return res.status(400).json({
        success: false,
        message: 'A construction partnered firm with this email or CAC Registration Number already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const newPartner = await ConstructionPartner.create({
      companyName: String(companyName).trim(),
      contactPerson: String(contactPerson).trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      regNumber: cleanReg,
      password: hashedPassword,
      status: 'ACTIVE',
      tokenVersion: 0,
    });

    const token = jwt.sign(
      {
        id: newPartner._id,
        email: newPartner.email,
        role: 'CONSTRUCTION_PARTNER',
        accountType: 'CONSTRUCTION',
        tokenVersion: 0,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'CONSTRUCTION_REGISTER', account: newPartner, role: 'CONSTRUCTION_PARTNER', status: 'SUCCESS' });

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
    console.error('registerConstructionPartner error:', error);
    return res.status(500).json({ success: false, message: 'Server error during construction partner registration.' });
  }
};

export const loginConstructionPartner = async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || '').toLowerCase().trim();
    const password = String(req.body?.password || '');

    if (!cleanEmail || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const partner = await ConstructionPartner.findOne({ email: cleanEmail });
    if (!partner) {
      await auditAuth(req, { action: 'CONSTRUCTION_LOGIN', email: cleanEmail, role: 'CONSTRUCTION_PARTNER', status: 'FAILURE', reason: 'NOT_FOUND' });
      return res.status(400).json({ success: false, message: 'Invalid partner firm credentials.' });
    }

    if (isAccountLocked(partner)) {
      await auditAuth(req, { action: 'CONSTRUCTION_LOGIN', account: partner, role: 'CONSTRUCTION_PARTNER', status: 'FAILURE', reason: 'LOCKED' });
      return res.status(423).json({ success: false, message: 'Account temporarily locked after too many failed attempts.' });
    }

    if (partner.status !== 'ACTIVE') {
      await auditAuth(req, { action: 'CONSTRUCTION_LOGIN', account: partner, role: 'CONSTRUCTION_PARTNER', status: 'FAILURE', reason: partner.status });
      return res.status(403).json({ success: false, message: `Partner firm account is ${partner.status.toLowerCase()}.` });
    }

    const isMatch = await bcrypt.compare(password, partner.password);
    if (!isMatch) {
      const { locked, remaining } = await recordFailedLogin(ConstructionPartner, partner);
      await auditAuth(req, { action: 'CONSTRUCTION_LOGIN', account: partner, role: 'CONSTRUCTION_PARTNER', status: 'FAILURE', reason: locked ? 'LOCKOUT_TRIGGERED' : 'BAD_PASSWORD' });
      return res.status(locked ? 423 : 400).json({
        success: false,
        message: locked
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : `Invalid partner firm credentials. ${remaining} attempt(s) left.`,
      });
    }

    await clearLoginAttempts(ConstructionPartner, partner);

    const token = jwt.sign(
      {
        id: partner._id,
        email: partner.email,
        role: 'CONSTRUCTION_PARTNER',
        accountType: 'CONSTRUCTION',
        tokenVersion: partner.tokenVersion ?? 0,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h', algorithm: 'HS256' }
    );

    await auditAuth(req, { action: 'CONSTRUCTION_LOGIN', account: partner, role: 'CONSTRUCTION_PARTNER', status: 'SUCCESS' });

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
    console.error('loginConstructionPartner error:', error);
    return res.status(500).json({ success: false, message: 'Server error during partner authentication.' });
  }
};

export const logoutConstructionPartner = async (req, res) => {
  await auditAuth(req, { action: 'CONSTRUCTION_LOGOUT', account: req.user, role: 'CONSTRUCTION_PARTNER', status: 'SUCCESS' });
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
};

export const getConstructionBankSettings = async (req, res) => {
  try {
    const partnerId = req.user?._id || req.user?.id;
    const partner = await ConstructionPartner.findById(partnerId).select('-password');
    if (!partner) return res.status(404).json({ success: false, message: 'Construction partner not found.' });

    return res.status(200).json({
      success: true,
      bankDetails: {
        bankName: partner.bankName || '',
        accountName: partner.accountName || partner.companyName || '',
        accountNumber: partner.accountNumber || '',
        sortCode: partner.sortCode || '',
        bvnStatus: partner.accountNumber ? 'VERIFIED' : 'NOT_SET',
        verificationDate: partner.bankVerifiedAt ? partner.bankVerifiedAt.toISOString().split('T')[0] : null,
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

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
          bankName: String(bankName).trim(),
          accountName: String(accountName).trim(),
          accountNumber: String(accountNumber).trim(),
          sortCode: String(sortCode || '').trim(),
          bankVerifiedAt: new Date(),
        },
      },
      { new: true }
    ).select('-password');

    if (!partner) return res.status(404).json({ success: false, message: 'Construction partner not found.' });

    await PartnerFinanceWallet.findOneAndUpdate(
      { partnerId: partner._id },
      {
        $setOnInsert: { partnerModel: 'ConstructionPartner' },
        $set: { bankName: partner.bankName, accountNumber: partner.accountNumber, accountName: partner.accountName },
      },
      { upsert: true }
    );

    await FinancePayoutRequest.updateMany(
      { beneficiaryId: partner._id, streamId: 'construction-fee', stage: { $in: ['INITIATED', 'IN_PROGRESS'] } },
      {
        $set: {
          bankName: partner.bankName,
          accountNumber: partner.accountNumber,
          accountDetails: `${partner.bankName} ••• ${partner.accountNumber.slice(-4)} (${partner.accountName})`,
        },
      }
    );

    await auditAuth(req, { action: 'CONSTRUCTION_BANK_UPDATE', account: partner, role: 'CONSTRUCTION_PARTNER', status: 'SUCCESS' });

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
  } catch {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};