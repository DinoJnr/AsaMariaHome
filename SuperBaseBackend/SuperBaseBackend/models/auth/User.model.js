import mongoose from 'mongoose';

const bankAccountSchema = new mongoose.Schema({
  bankName: { type: String, required: true },
  accountNumber: { type: String, required: true },
  accountName: { type: String, required: true },
  isPrimary: { type: Boolean, default: false },
});

const cautionEscrowSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true },
    propertyTitle: { type: String, required: true },
    category: {
      type: String,
      enum: ['House Rental', 'Short-Let'],
      required: true,
    },
    cautionAmount: { type: Number, required: true, default: 0 },
    status: {
      type: String,
      enum: ['Active Tenancy', 'Checked Out', 'Inspection Pending', 'Refunded', 'Forfeited'],
      default: 'Active Tenancy',
    },
    inspectionWindowHours: { type: Number, default: 72 },
    checkOutDate: { type: Date },
    refundRequestedAt: { type: Date },
  },
  { timestamps: true }
);

const transactionSchema = new mongoose.Schema(
  {
    txRef: { type: String, required: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'Deposit',
        'Wallet Top-Up',
        'Bank Withdrawal',
        'Caution Fee Lock',
        'Caution Refund',
        'Property Purchase',
        'Rent Payment',
        'Rental Lease',
        'Rental Lease Fee',
        'Legal Fee',
        'Legal Verification',
        'Service Charge',
        'Construction Escrow',
      ],
      required: true,
    },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    status: {
      type: String,
      enum: ['Completed', 'Pending', 'In Escrow', 'Failed'],
      default: 'Completed',
    },
  },
  { timestamps: true }
);

const notificationSchema = new mongoose.Schema(
  {
    emailAlerts: { type: Boolean, default: true },
    smsAlerts: { type: Boolean, default: false },
    escrowUpdates: { type: Boolean, default: true },
    securityAlerts: { type: Boolean, default: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    address: { type: String, default: '' },
    bio: { type: String, default: '' },
    avatar: { type: String, default: '' },
    transactionPin: { type: String, default: null },
    role: { type: String, enum: ['USER', 'AGENT', 'ADMIN'], default: 'USER' },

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

    // Wallet & Financial Escrow
    walletBalance: { type: Number, default: 0, min: 0 },
    pendingWithdrawal: { type: Number, default: 0, min: 0 },
    cautionEscrows: [cautionEscrowSchema],
    transactions: [transactionSchema],

    bankAccounts: [bankAccountSchema],
    notifications: {
      type: notificationSchema,
      default: () => ({
        emailAlerts: true,
        smsAlerts: false,
        escrowUpdates: true,
        securityAlerts: true,
      }),
    },
    acceptTerms: { type: Boolean, required: true, default: false },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, status: 1 });

export default mongoose.model('User', userSchema);