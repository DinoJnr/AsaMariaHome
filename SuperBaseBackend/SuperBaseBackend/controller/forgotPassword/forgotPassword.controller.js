import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';

import User from '../../models/auth/User.model.js';
import Agent from '../../models/auth/Agent.model.js';
import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { Workforce } from '../../models/auth/Workforce.model.js';
import { ConstructionPartner } from '../../models/construction/ConstructionPartner.model.js';
import PasswordResetOtp from '../../models/forgotPassword/PasswordResetOtp.model.js';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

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
    case 'USER':
      return User;
    case 'AGENT':
      return Agent;
    case 'LEGAL':
      return LegalCounsel;
    case 'SERVICE':
      return Workforce;
    case 'CONSTRUCTION':
      return ConstructionPartner;
    default:
      return null;
  }
};

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: {
      user: process.env.SMTP_USER || process.env.EMAIL_USER,
      pass: process.env.SMTP_PASS || process.env.EMAIL_PASS,
    },
  });

const sendOtpEmail = async ({ to, otp, role }) => {
  const transporter = createTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || process.env.EMAIL_USER;
  await transporter.sendMail({
    from: `"AsaMaria Security" <${from}>`,
    to,
    subject: `${otp} is your AsaMaria password reset code`,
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
};

// POST /forgot-password/request
export const requestForgotPasswordOtp = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = normalizeRole(req.body?.role);

    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    if (!role) {
      return res.status(400).json({ success: false, message: 'Invalid account role specified.' });
    }

    const Model = getModelForRole(role);
    const account = await Model.findOne({ email }).select('_id email');
    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'No account found with that email for this portal.',
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    // Invalidate any previous unused OTPs for this email + role
    await PasswordResetOtp.updateMany(
      { email, role, used: false },
      { $set: { used: true } }
    );

    await PasswordResetOtp.create({
      email,
      role,
      otpHash: sha256(otp),
      expiresAt,
    });

    await sendOtpEmail({ to: email, otp, role });

    return res.status(200).json({
      success: true,
      message: 'A 6-digit verification code has been sent to your email.',
    });
  } catch (err) {
    console.error('requestForgotPasswordOtp error:', err);
    return res.status(500).json({
      success: false,
      message: 'Could not send verification code. Please try again.',
    });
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

    const record = await PasswordResetOtp.findOne({
      email,
      role,
      used: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!record) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      record.used = true;
      await record.save();
      return res.status(429).json({
        success: false,
        message: 'Too many failed attempts. Please request a new code.',
      });
    }

    if (sha256(otp) !== record.otpHash) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({ success: false, message: 'Incorrect verification code.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    record.verified = true;
    record.resetTokenHash = sha256(resetToken);
    record.expiresAt = new Date(Date.now() + OTP_TTL_MS);
    await record.save();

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

    const record = await PasswordResetOtp.findOne({
      email,
      role,
      verified: true,
      used: false,
      resetTokenHash: sha256(resetToken),
      expiresAt: { $gt: new Date() },
    });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'Reset session expired or invalid. Please start again.',
      });
    }

    const Model = getModelForRole(role);
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const updated = await Model.findOneAndUpdate(
      { email },
      { $set: { password: hashedPassword } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    record.used = true;
    await record.save();

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully. You can now sign in.',
    });
  } catch (err) {
    console.error('resetPasswordWithOtp error:', err);
    return res.status(500).json({ success: false, message: 'Could not update password. Please try again.' });
  }
};