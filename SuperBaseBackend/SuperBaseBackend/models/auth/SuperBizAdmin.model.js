import mongoose from 'mongoose';

const superBizAdminSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    designation: { type: String, trim: true, default: 'Admin Operations Officer' },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['SUPER_ADMIN', 'SUB_ADMIN'],
      default: 'SUB_ADMIN',
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED'],
      default: 'ACTIVE',
      index: true,
    },

    // Account Security & Session Control
    tokenVersion: { type: Number, default: 0 },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
  },
  { timestamps: true }
);

superBizAdminSchema.index({ role: 1, status: 1 });

export const SuperBizAdmin = mongoose.model('SuperBizAdmin', superBizAdminSchema);