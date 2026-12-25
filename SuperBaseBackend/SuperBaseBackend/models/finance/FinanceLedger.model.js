import mongoose from 'mongoose';

// 1. Unified Withdrawal & Disbursement Queue across all 6 streams
const financePayoutRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true, index: true },
    streamId: {
      type: String,
      enum: [
        'agent-fee',
        'legal-fee',
        'fieldwork-force',
        'construction-fee',
        'caution-refund',
        'user-wallet',
      ],
      required: true,
      index: true,
    },
    streamTitle: { type: String, required: true },

    // Reference to underlying entity (Agent, LegalCounsel, Workforce, ConstructionPartner, or User/Activity)
    beneficiaryModel: {
      type: String,
      enum: ['Agent', 'LegalCounsel', 'Workforce', 'ConstructionPartner', 'User'],
      required: true,
    },
    beneficiaryId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    beneficiaryName: { type: String, required: true },
    beneficiaryEmail: { type: String, lowercase: true, trim: true, default: '' },
    beneficiaryPhone: { type: String, default: '' },
    beneficiaryCode: { type: String, default: '' },
    specialtyOrAgency: { type: String, default: '' },

    // Banking Snapshot
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    accountDetails: { type: String, default: '' },

    // Fee & Property/Project Context
    feeType: { type: String, default: 'Standard Disbursement' },
    propertyRef: { type: String, default: '' },
    activityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', default: null },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'BuildProject', default: null },

    // Amounts & Stage
    requestedAmount: { type: Number, required: true, min: 0 },
    payableAmount: { type: Number, required: true, min: 0 },
    stage: {
      type: String,
      enum: ['INITIATED', 'IN_PROGRESS', 'PAID', 'REJECTED'],
      default: 'INITIATED',
      index: true,
    },
    notes: { type: String, default: '' },
    createdBy: { type: String, default: '' },
    processedBy: { type: String, default: '' },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

financePayoutRequestSchema.index({ streamId: 1, stage: 1, createdAt: -1 });
financePayoutRequestSchema.index({ beneficiaryId: 1, createdAt: -1 });

// 2. Partner Ledger Wallet (for LegalCounsel, Workforce & ConstructionPartner cumulative tracking)
const partnerFinanceWalletSchema = new mongoose.Schema(
  {
    partnerModel: {
      type: String,
      enum: ['LegalCounsel', 'Workforce', 'ConstructionPartner'],
      required: true,
    },
    partnerId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true, index: true },
    availableBalance: { type: Number, default: 0, min: 0 },
    totalPaidOut: { type: Number, default: 0, min: 0 },
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    accountName: { type: String, default: '' },
  },
  { timestamps: true }
);

// 3. Master Outward Payout & Caution Deduction History (for FinancialPayoutHistoryManager & PropertyLedgerManager)
const outwardTransactionSchema = new mongoose.Schema(
  {
    txnId: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, default: '' },
    propertyObjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
    propertyName: { type: String, required: true },
    description: { type: String, required: true },
    deductionType: {
      type: String,
      enum: ['SHARED_COMPOUND', 'SINGLE_TENANT', 'CAUTION_REFUND', 'DIRECT_DISBURSEMENT'],
      required: true,
    },
    providerName: { type: String, required: true },
    providerGmail: { type: String, required: true, lowercase: true, trim: true },
    grossInvoice: { type: Number, required: true },
    tenantDebitedTotal: { type: Number, required: true },
    providerNetPaid: { type: Number, required: true },
    platformFeeEarned: { type: Number, default: 0 },
    affectedTenants: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        activityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity' },
        name: String,
        debitedAmount: Number,
      },
    ],
    status: { type: String, enum: ['COMPLETED', 'PENDING'], default: 'COMPLETED' },
  },
  { timestamps: true }
);

outwardTransactionSchema.index({ createdAt: -1 });
outwardTransactionSchema.index({ propertyObjectId: 1, createdAt: -1 });

export const FinancePayoutRequest = mongoose.model('FinancePayoutRequest', financePayoutRequestSchema);
export const PartnerFinanceWallet = mongoose.model('PartnerFinanceWallet', partnerFinanceWalletSchema);
export const OutwardTransaction = mongoose.model('OutwardTransaction', outwardTransactionSchema);