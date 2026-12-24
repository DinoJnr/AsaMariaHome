import mongoose from 'mongoose';

const passwordResetOtpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    role: {
      type: String,
      enum: ['USER', 'AGENT', 'LEGAL', 'SERVICE', 'CONSTRUCTION'],
      required: true,
      index: true,
    },
    otpHash: { type: String, required: true },
    resetTokenHash: { type: String, default: null },
    verified: { type: Boolean, default: false },
    used: { type: Boolean, default: false },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

export const PasswordResetOtp = mongoose.model('PasswordResetOtp', passwordResetOtpSchema);
export default PasswordResetOtp;