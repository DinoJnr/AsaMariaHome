import crypto from 'crypto';
import bcrypt from 'bcryptjs';

import User from '../../models/auth/User.model.js';
import Agent from '../../models/auth/Agent.model.js';
import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { Workforce } from '../../models/auth/Workforce.model.js';
import { ConstructionPartner } from '../../models/construction/ConstructionPartner.model.js';
import PasswordResetOtp from '../../models/forgotPassword/PasswordResetOtp.model.js';
import { sendMail } from '../../utils/mailer.js';
import { writeAudit } from '../../utils/audit.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const UNIFORM_REQUEST_MSG =
  'If an account exists for that email in this portal, a 6-digit verification code has been sent.';

const normalizeRole = (raw = '') => {
  const r = String(raw).trim().toUpperCase();
  if (r === 'USER' || r === 'BUYER' || r === 'TENANT') return 'USER';
  if (r === 'AGENT' || r === 'AGENCY_ADMIN') return 'AGENT';
  if (r === 'LEGAL') return 'LEGAL';
  if (r === 'SERVICE' || r === 'WORKFORCE' || r === 'FIELDWORK') return 'SERVICE';
  if (r === 'CONSTRUCTION' || r === 'CONSTRUCTION_PARTNER') return 'CONSTRUCTION';
  return null;
};

const getModelForRole = (role) => {
  switch (role) {
    case 'USER': return User;
    case 'AGENT': return Agent;
    case 'LEGAL': return LegalCounsel;
    case 'SERVICE': return Workforce;
    case 'CONSTRUCTION': return ConstructionPartner;
    default: return null;
  }
};

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

const sendOtpEmail = ({ to, otp, role }) =>
  sendMail({
    to,
    subject: `${otp} is your AsaMaria password reset code`,
    text: `Your AsaMaria (${role}) password reset code is ${otp}. It expires in 10 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;background:#0f172a;color:#f8fafc;padding:28px;border-radius:16px;">
        <h2 style="margin:0 0 8px;color:#ffffff;">Password Reset Code</h2>
        <p style="margin:0 0 18px;font-size:13px;color:#94a3b8;">
          Use the 6-digit code below to reset your AsaMaria (${role}) account password. It expires in 10 minutes.
        </p>
        <div style="background:#020617;border:1px solid #334155;border-radius:12px;padding:16px;text-align:center;font-size:28px;font-weight:800;letter-spacing:8px;color:#f59e0b;">
          ${otp}
        </div>
        <p style="margin:18px 0 0;font-size:12px;color:#64748b;">
          If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });

// POST /forgot-password/request
export const requestForgotPasswordOtp = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = normalizeRole(req.body?.role);

    if (!email || !email.includes('@') || !role) {
      return res.status(400).json({ success: false, message: 'Valid email and role are required.' });
    }

    const Model = getModelForRole(role);
    const account = await Model.findOne({ email }).select('_id email');

    // Always return the same 200 message so attackers cannot enumerate accounts
    if (!account) {
      await writeAudit(req, { action: 'OTP_REQUEST', email, actorRole: role, status: 'FAILURE', metadata: { reason: 'NOT_FOUND' } });
      return res.status(200).json({ success: true, message: UNIFORM_REQUEST_MSG });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await PasswordResetOtp.updateMany({ email, role, used: false }, { $set: { used: true } });
    await PasswordResetOtp.create({ email, role, otpHash: sha256(otp), expiresAt });

    await writeAudit(req, { action: 'OTP_REQUEST', actorId: account._id, email, actorRole: role, status: 'SUCCESS' });

    // Send via pooled transporter
    await sendOtpEmail({ to: email, otp, role });

    return res.status(200).json({ success: true, message: UNIFORM_REQUEST_MSG });
  } catch (err) {
    console.error('requestForgotPasswordOtp error:', err);
    return res.status(500).json({ success: false, message: 'Could not send verification code. Please try again.' });
  }
};

// POST /forgot-password/verify
export const verifyForgotPasswordOtp = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = normalizeRole(req.body?.role);
    const otp = String(req.body?.otp || '').trim();

    if (!email || !role || otp.length !== 6) {
      return res.status(400).json({ success: false, message: 'Email, role, and 6-digit OTP are required.' });
    }

    // Atomically increment attempts only while below MAX_ATTEMPTS
    const record = await PasswordResetOtp.findOneAndUpdate(
      {
        email,
        role,
        used: false,
        verified: false,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: MAX_ATTEMPTS },
      },
      { $inc: { attempts: 1 } },
      { sort: { createdAt: -1 }, new: true }
    );

    if (!record) {
      return res.status(400).json({ success: false, message: 'Invalid, expired, or locked verification code.' });
    }

    if (sha256(otp) !== record.otpHash) {
      if (record.attempts >= MAX_ATTEMPTS) {
        await PasswordResetOtp.updateOne({ _id: record._id }, { $set: { used: true } });
        return res.status(429).json({ success: false, message: 'Too many failed attempts. Please request a new code.' });
      }
      return res.status(400).json({ success: false, message: 'Incorrect verification code.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    await PasswordResetOtp.updateOne(
      { _id: record._id },
      { $set: { verified: true, resetTokenHash: sha256(resetToken), expiresAt: new Date(Date.now() + OTP_TTL_MS) } }
    );

    return res.status(200).json({
      success: true,
      message: 'Code verified. You can now set a new password.',
      resetToken,
    });
  } catch (err) {
    console.error('verifyForgotPasswordOtp error:', err);
    return res.status(500).json({ success: false, message: 'Verification failed. Please try again.' });
  }
};

// POST /forgot-password/reset
export const resetPasswordWithOtp = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = normalizeRole(req.body?.role);
    const resetToken = String(req.body?.resetToken || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (!email || !role || !resetToken) {
      return res.status(400).json({ success: false, message: 'Missing reset session details.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    // Atomically claim the reset record so it cannot be replayed in parallel
    const record = await PasswordResetOtp.findOneAndUpdate(
      {
        email,
        role,
        verified: true,
        used: false,
        resetTokenHash: sha256(resetToken),
        expiresAt: { $gt: new Date() },
      },
      { $set: { used: true } },
      { new: true }
    );

    if (!record) {
      return res.status(400).json({ success: false, message: 'Reset session expired or invalid. Please start again.' });
    }

    const Model = getModelForRole(role);
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Revoke all previously issued JWTs by incrementing tokenVersion
    const updated = await Model.findOneAndUpdate(
      { email },
      { $set: { password: hashedPassword, loginAttempts: 0, lockUntil: null }, $inc: { tokenVersion: 1 } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    await writeAudit(req, { action: 'PASSWORD_RESET', actorId: updated._id, email, actorRole: role, status: 'SUCCESS' });

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully. You can now sign in.',
    });
  } catch (err) {
    console.error('resetPasswordWithOtp error:', err);
    return res.status(500).json({ success: false, message: 'Could not update password. Please try again.' });
  }
};