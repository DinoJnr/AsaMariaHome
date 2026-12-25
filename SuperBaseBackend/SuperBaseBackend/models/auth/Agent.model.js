import mongoose from 'mongoose';

// Sub-schema for Bank Accounts
const bankAccountSchema = new mongoose.Schema(
  {
    bankName: { type: String, required: true, trim: true },
    accountNumber: { type: String, required: true, trim: true },
    accountName: { type: String, required: true, trim: true },
    isPrimary: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Sub-schema for In-App Agent Transactions & Wallet Log
const transactionSchema = new mongoose.Schema(
  {
    txRef: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'Deposit',
        'Bank Withdrawal',
        'Inspection Fee',
        'Transport Allowance',
        'Field Logistics Fee',
        'Sale Commission',
        'Rental Lease Fee',
      ],
      required: true,
    },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    status: {
      type: String,
      enum: ['Completed', 'Pending', 'In Escrow', 'Failed'],
      default: 'Pending',
    },
    dealPrice: { type: Number, default: 0 },
    commissionRate: { type: Number, default: 0 },
    clientName: { type: String, default: '' },
    location: { type: String, default: '' },
    remarks: { type: String, default: '' },
  },
  { timestamps: true }
);

// Sub-schema for Agent Notification Preferences
const notificationSchema = new mongoose.Schema(
  {
    emailAlerts: { type: Boolean, default: true },
    smsAlerts: { type: Boolean, default: false },
    escrowAlerts: { type: Boolean, default: true },
    inspectionRequests: { type: Boolean, default: true },
    securityAlerts: { type: Boolean, default: true },
    bidOfferAlerts: { type: Boolean, default: true },
  },
  { _id: false }
);

// Consolidated Agent Schema
const agentSchema = new mongoose.Schema(
  {
    // Profile & Auth
    name: { type: String, required: true, trim: true },
    agencyName: { type: String, trim: true, default: '' },
    agentLicenseNo: { type: String, trim: true, default: '' },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    avatar: { type: String, default: '' },
    officeAddress: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, default: '' },
    transactionPin: { type: String, default: null },
    role: { type: String, enum: ['AGENT', 'AGENCY_ADMIN'], default: 'AGENT' },

    // Account Security & Session Control
    status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED', 'PENDING', 'BANNED'],
      default: 'ACTIVE',
      index: true,
    },
    tokenVersion: { type: Number, default: 0 },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    pinAttempts: { type: Number, default: 0 },
    pinLockedUntil: { type: Date, default: null },

    // Financial Wallet Balances
    availableBalance: { type: Number, default: 0, min: 0 },
    pendingBalance: { type: Number, default: 0, min: 0 },
    totalRevenue: { type: Number, default: 0, min: 0 },

    // Embedded Lists
    transactions: [transactionSchema],
    bankAccounts: [bankAccountSchema],

    notifications: {
      type: notificationSchema,
      default: () => ({
        emailAlerts: true,
        smsAlerts: false,
        escrowAlerts: true,
        inspectionRequests: true,
        securityAlerts: true,
        bidOfferAlerts: true,
      }),
    },
    acceptTerms: { type: Boolean, required: true, default: false },
  },
  { timestamps: true }
);

agentSchema.index({ role: 1, status: 1 });

export default mongoose.model('Agent', agentSchema);