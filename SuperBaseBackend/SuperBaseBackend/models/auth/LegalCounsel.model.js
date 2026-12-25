import mongoose from 'mongoose';

const legalBankAccountSchema = new mongoose.Schema({
  bankName: { type: String, required: true, trim: true },
  accountNumber: { type: String, required: true, trim: true },
  accountName: { type: String, required: true, trim: true },
  isPrimary: { type: Boolean, default: false },
});

const legalCounselSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    legalRollNumber: { type: String, required: true, unique: true, trim: true },
    role: { type: String, default: 'LEGAL' },
    avatar: { type: String, default: '' }, // Profile Picture URL
    isVerified: { type: Boolean, default: false },
    status: { type: String, enum: ['Pending', 'Active', 'Suspended'], default: 'Pending', index: true },

    // Account Security & Session Control
    tokenVersion: { type: Number, default: 0 },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    pinAttempts: { type: Number, default: 0 },
    pinLockedUntil: { type: Date, default: null },

    // Transaction PIN & Multi-Account Settlement
    transactionPin: { type: String, select: false, default: null },
    bankAccounts: { type: [legalBankAccountSchema], default: [] },
    bankName: { type: String, trim: true, default: '' },
    accountNumber: { type: String, trim: true, default: '' },
    accountName: { type: String, trim: true, default: '' },

    firmName: { type: String, trim: true, default: '' },
    specialties: [{ type: String, enum: ['rentals', 'sales', 'commercial', 'general'] }],
    areas: [{ type: String, trim: true }],
    availability: { type: String, enum: ['available', 'busy', 'unavailable'], default: 'available' },
    maxCases: { type: Number, default: 10 },
    standardRate: { type: Number, default: 9, min: 0, max: 100 },
    minRate: { type: Number, default: 5, min: 0, max: 100 },
    rating: { type: Number, default: 0 },
    completedCases: { type: Number, default: 0 },
  },
  { timestamps: true }
);

legalCounselSchema.index({ status: 1, availability: 1 });

export const LegalCounsel = mongoose.model('LegalCounsel', legalCounselSchema);