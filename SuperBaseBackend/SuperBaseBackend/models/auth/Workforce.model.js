import mongoose from 'mongoose';

const tradeCredentialSchema = new mongoose.Schema(
  {
    tradeName: { type: String, required: true },
    tradeKey: { type: String, default: '' },
    status: { type: String, enum: ['Verified', 'Pending Verification'], default: 'Verified' },
    associationName: { type: String, default: '' },
    associationRefNumber: { type: String, default: '' },
    executiveName: { type: String, default: '' },
    executivePhone: { type: String, default: '' },
    workmanshipCertUrl: { type: String, default: '' },
    workmanshipCertName: { type: String, default: '' },
  },
  { _id: true }
);

const bankAccountSchema = new mongoose.Schema(
  {
    bankName: { type: String, required: true, trim: true },
    accountNumber: { type: String, required: true, trim: true },
    accountName: { type: String, required: true, trim: true },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true, timestamps: true }
);

const workforceSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Full name is required'], trim: true },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true },
    phone: { type: String, required: [true, 'Phone number is required'], trim: true },
    password: { type: String, required: [true, 'Password is required'] },
    transactionPin: { type: String, default: null, select: false },
    serviceCategory: { type: String, required: [true, 'Service category is required'] },
    tradeKey: { type: String, default: 'general', lowercase: true, trim: true },
    companyName: { type: String, default: '' },
    areas: { type: [String], default: ['Lekki', 'Victoria Island', 'Ikoyi', 'Ikeja'] },
    maxJobs: { type: Number, default: 5 },
    rating: { type: Number, default: 4.9 },
    dutyStatus: {
      type: String,
      enum: ['Available', 'On Site', 'Off Duty'],
      default: 'Available',
    },
    trades: [tradeCredentialSchema],
    governmentIdUrl: { type: String, default: '' },
    governmentIdName: { type: String, default: '' },
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    accountName: { type: String, default: '' },
    bankAccounts: { type: [bankAccountSchema], default: [] },
    role: { type: String, default: 'SERVICE' },
    isVerified: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['active', 'Active', 'ACTIVE', 'suspended', 'Suspended', 'SUSPENDED', 'Pending', 'PENDING', 'Frozen', 'FROZEN'],
      default: 'Active',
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

workforceSchema.index({ tradeKey: 1, dutyStatus: 1, status: 1 });

export const Workforce = mongoose.model('Workforce', workforceSchema);
export default Workforce;