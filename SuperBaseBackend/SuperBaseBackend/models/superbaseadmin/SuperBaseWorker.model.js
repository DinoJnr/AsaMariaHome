import mongoose from 'mongoose';

const superBaseWorkerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    companyEmail: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    transactionPin: { type: String, select: false, default: null },
    allowedPortals: [
      {
        type: String,
        enum: ['home_admin', 'financial_portal', 'property_care'],
      },
    ],
    hasAllAccess: { type: Boolean, default: false },
    accountStatus: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED'],
      default: 'ACTIVE',
      index: true,
    },

    // Account Security & Session Control
    tokenVersion: { type: Number, default: 0 },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    pinAttempts: { type: Number, default: 0 },
    pinLockedUntil: { type: Date, default: null },
  },
  { timestamps: true }
);

export const SuperBaseWorker = mongoose.model('SuperBaseWorker', superBaseWorkerSchema);