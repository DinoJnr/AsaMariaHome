import bcrypt from 'bcryptjs';
import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { PartnerFinanceWallet } from '../../models/finance/FinanceLedger.model.js';
import { HttpError } from '../../utils/error.js';
import cloudinary from '../../config/db.js';

// GET /legalprofile/profile
export const getLegalProfile = async (req, res) => {
  if (!req.user || !req.user._id) {
    throw new HttpError(401, 'User missing from authorization context.');
  }

  const counsel = await LegalCounsel.findById(req.user._id).select('-password +transactionPin');
  if (!counsel) throw new HttpError(404, 'Legal practitioner profile not found.');

  const hasPin = Boolean(counsel.transactionPin);

  res.json({
    success: true,
    profile: {
      id: counsel._id,
      fullName: counsel.name || '',
      email: counsel.email || '',
      phone: counsel.phone || '',
      avatarUrl: counsel.avatar || '',
      firmName: counsel.firmName || counsel.name || '',
      leadCounsel: counsel.name || '',
      cacNumber: counsel.legalRollNumber || '',
      scnNumber: counsel.legalRollNumber || '',
      barAssociationNo: counsel.legalRollNumber || '',
      specialties: counsel.specialties || [],
      areas: counsel.areas || [],
      standardRate: counsel.standardRate || 9,
      minRate: counsel.minRate || 5,
      isVerified: Boolean(counsel.isVerified),
      hasPin,
      bankAccounts: counsel.bankAccounts || [],
      bankName: counsel.bankName || '',
      accountNumber: counsel.accountNumber || '',
      accountName: counsel.accountName || '',
    },
  });
};

// PUT /legalprofile/profile/firm-identity (UNCHANGED)
export const updateFirmIdentity = async (req, res) => {
  const { firmName, leadCounsel, cacNumber, scnNumber, barAssociationNo } = req.body;

  const counsel = await LegalCounsel.findById(req.user._id);
  if (!counsel) throw new HttpError(404, 'Legal practitioner profile not found.');

  if (firmName !== undefined) counsel.firmName = firmName;
  if (leadCounsel !== undefined) counsel.name = leadCounsel;
  if (scnNumber !== undefined) counsel.legalRollNumber = scnNumber;

  await counsel.save();

  res.json({
    success: true,
    message: 'Firm profile updated successfully.',
    profile: {
      id: counsel._id,
      fullName: counsel.name,
      email: counsel.email,
      phone: counsel.phone,
      avatarUrl: counsel.avatar || '',
      firmName: counsel.firmName,
      leadCounsel: counsel.name,
      cacNumber: cacNumber || counsel.legalRollNumber,
      scnNumber: counsel.legalRollNumber,
      barAssociationNo: barAssociationNo || counsel.legalRollNumber,
      isVerified: Boolean(counsel.isVerified),
    },
  });
};

// PUT /legalprofile/profile/account-security
export const updateAccountSecurity = async (req, res) => {
  const { fullName, email, phone, avatarUrl, pin } = req.body;

  const counsel = await LegalCounsel.findById(req.user._id).select('+transactionPin');
  if (!counsel) throw new HttpError(404, 'Legal practitioner profile not found.');

  // Require PIN if phone number is being changed
  if (phone !== undefined && phone.trim() !== counsel.phone) {
    if (!counsel.transactionPin) {
      throw new HttpError(400, 'Please set your transaction PIN first.');
    }
    if (!pin) {
      throw new HttpError(400, 'Transaction PIN is required to change your phone number.');
    }
    const isMatch = await bcrypt.compare(String(pin), counsel.transactionPin);
    if (!isMatch) {
      throw new HttpError(401, 'Incorrect transaction PIN.');
    }
    counsel.phone = phone.trim();
  }

  if (fullName !== undefined) counsel.name = fullName;
  if (email !== undefined) counsel.email = email;

  if (req.file) {
    try {
      const b64 = Buffer.from(req.file.buffer).toString('base64');
      const dataURI = `data:${req.file.mimetype};base64,${b64}`;
      const uploadResponse = await cloudinary.uploader.upload(dataURI, {
        folder: 'legal_avatars',
      });
      counsel.avatar = uploadResponse.secure_url;
    } catch (uploadErr) {
      console.error('Cloudinary upload error:', uploadErr.message);
    }
  } else if (avatarUrl !== undefined) {
    counsel.avatar = avatarUrl;
  }

  await counsel.save();

  res.json({
    success: true,
    message: 'Account security profile updated successfully.',
    profile: {
      fullName: counsel.name,
      email: counsel.email,
      phone: counsel.phone,
      avatarUrl: counsel.avatar || '',
    },
  });
};

// PATCH /legalprofile/pin
export const updateLegalPin = async (req, res) => {
  const { pin, currentPin } = req.body;

  if (!pin || !/^\d{4}$/.test(String(pin))) {
    throw new HttpError(400, 'PIN must be exactly 4 digits.');
  }

  const counsel = await LegalCounsel.findById(req.user._id).select('+transactionPin');
  if (!counsel) throw new HttpError(404, 'Legal practitioner not found.');

  if (counsel.transactionPin) {
    if (!currentPin) {
      throw new HttpError(400, 'Current transaction PIN is required.');
    }
    const isMatch = await bcrypt.compare(String(currentPin), counsel.transactionPin);
    if (!isMatch) {
      throw new HttpError(401, 'Current transaction PIN is incorrect.');
    }
  }

  const salt = await bcrypt.genSalt(10);
  counsel.transactionPin = await bcrypt.hash(String(pin), salt);
  await counsel.save();

  res.status(200).json({
    success: true,
    message: 'Transaction PIN updated successfully.',
    hasPin: true,
  });
};

// POST /legalprofile/bank-accounts
export const addLegalBankAccount = async (req, res) => {
  const { bankName, accountNumber, accountName, pin } = req.body;

  if (!bankName || !accountNumber || !accountName) {
    throw new HttpError(400, 'Bank name, account number, and account name are required.');
  }

  const counsel = await LegalCounsel.findById(req.user._id).select('+transactionPin');
  if (!counsel) throw new HttpError(404, 'Legal practitioner not found.');

  if (!counsel.transactionPin) {
    throw new HttpError(400, 'Please set your transaction PIN first.');
  }

  if (!pin) {
    throw new HttpError(400, 'Transaction PIN is required.');
  }

  const isMatch = await bcrypt.compare(String(pin), counsel.transactionPin);
  if (!isMatch) {
    throw new HttpError(401, 'Incorrect transaction PIN.');
  }

  const isFirst = !counsel.bankAccounts || counsel.bankAccounts.length === 0;
  counsel.bankAccounts.push({
    bankName: bankName.trim(),
    accountNumber: accountNumber.trim(),
    accountName: accountName.trim(),
    isPrimary: isFirst,
  });

  if (isFirst) {
    counsel.bankName = bankName.trim();
    counsel.accountNumber = accountNumber.trim();
    counsel.accountName = accountName.trim();

    await PartnerFinanceWallet.findOneAndUpdate(
      { partnerId: counsel._id },
      {
        $setOnInsert: { partnerModel: 'LegalCounsel' },
        $set: {
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          accountName: accountName.trim(),
        },
      },
      { upsert: true }
    );
  }

  await counsel.save();

  res.status(201).json({
    success: true,
    message: 'Settlement bank account added.',
    data: counsel.bankAccounts,
  });
};

// DELETE /legalprofile/bank-accounts/:bankId
export const removeLegalBankAccount = async (req, res) => {
  const { bankId } = req.params;

  const counsel = await LegalCounsel.findById(req.user._id);
  if (!counsel) throw new HttpError(404, 'Legal practitioner not found.');

  counsel.bankAccounts = (counsel.bankAccounts || []).filter(
    (acc) => acc._id.toString() !== bankId
  );

  if (counsel.bankAccounts.length > 0) {
    const primary = counsel.bankAccounts.find((a) => a.isPrimary) || counsel.bankAccounts[0];
    primary.isPrimary = true;
    counsel.bankName = primary.bankName;
    counsel.accountNumber = primary.accountNumber;
    counsel.accountName = primary.accountName;
  } else {
    counsel.bankName = '';
    counsel.accountNumber = '';
    counsel.accountName = '';
  }

  await counsel.save();

  res.status(200).json({
    success: true,
    message: 'Settlement bank account removed.',
    data: counsel.bankAccounts,
  });
};
