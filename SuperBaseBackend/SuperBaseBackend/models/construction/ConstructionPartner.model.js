import mongoose from 'mongoose';

const constructionPartnerSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    regNumber: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, default: 'CONSTRUCTION_PARTNER' },

    // Corporate Bank Payout Settings
    bankName: { type: String, default: '' },
    accountName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    sortCode: { type: String, default: '' },
    bankVerifiedAt: { type: Date, default: null },

    isVerified: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED'],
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

export const ConstructionPartner = mongoose.model('ConstructionPartner', constructionPartnerSchema);