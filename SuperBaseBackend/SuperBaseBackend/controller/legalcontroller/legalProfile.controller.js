import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { HttpError } from '../../utils/error.js';
import cloudinary from '../../config/db.js'; // Using your existing db.js Cloudinary config

// GET /legalprofile/profile
export const getLegalProfile = async (req, res) => {
  if (!req.user || !req.user._id) {
    throw new HttpError(401, 'User missing from authorization context.');
  }

  const counsel = await LegalCounsel.findById(req.user._id).select('-password');
  if (!counsel) throw new HttpError(404, 'Legal practitioner profile not found.');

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
    },
  });
};

// PUT /legalprofile/profile/firm-identity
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
  const { fullName, email, phone, avatarUrl } = req.body;

  const counsel = await LegalCounsel.findById(req.user._id);
  if (!counsel) throw new HttpError(404, 'Legal practitioner profile not found.');

  if (fullName !== undefined) counsel.name = fullName;
  if (email !== undefined) counsel.email = email;
  if (phone !== undefined) counsel.phone = phone;

  // Process image upload using req.file from upload.js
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