import mongoose from 'mongoose';

const breakdownItemSchema = new mongoose.Schema(
  {
    item: { type: String, required: true },
    category: { type: String, default: '' },
    qty: { type: Number, default: 1 },
    unit: { type: String, default: 'lot' },
    unitRate: { type: Number, default: 0 },
    cost: { type: Number, required: true, default: 0 },
  },
  { _id: false }
);

const tierSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    subtitle: { type: String, default: '' },
    directCost: { type: Number, required: true, default: 0 },
    breakdown: [breakdownItemSchema],
  },
  { _id: false }
);

const escrowTransactionSchema = new mongoose.Schema(
  {
    txId: { type: String, required: true },
    receiptRef: { type: String, required: true },
    amount: { type: Number, required: true },
    status: { type: String, default: 'Verified Wallet Escrow' },
    paidAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const siteUpdateSchema = new mongoose.Schema(
  {
    updateId: { type: String, required: true },
    sender: { type: String, default: '' },
    date: { type: String, required: true },
    subject: { type: String, required: true },
    phase: { type: String, default: '' },
    progressIncrease: { type: Number, default: 0 },
    overallProgress: { type: Number, default: 0 },
    message: { type: String, required: true },
    attachments: [{ type: String }],
  },
  { _id: false }
);

const buildProjectSchema = new mongoose.Schema(
  {
    ticketId: { type: String, required: true, unique: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    clientPhone: { type: String, default: '' },

    // Brief Details
    title: { type: String, required: true },
    propertyType: { type: String, required: true },
    scope: {
      type: String,
      enum: ['fresh_build', 'structural_completion', 'land_and_build'],
      required: true,
    },
    siteAddress: { type: String, default: '' },
    targetLocation: { type: String, default: '' },
    userBudget: { type: Number, required: true, default: 0 },
    timeline: { type: String, default: '' },
    architecturalPlan: { type: String, default: 'partner_architect' },
    blueprintUrl: { type: String, default: '' },

    // Workflow Status
    status: {
      type: String,
      enum: [
        'Pending',
        'Partner Assigned & In Review',
        'Partner Quote Submitted',
        'Quotation Ready',
        'Accepted',
        'Under Construction',
        'Completed',
        'Rejected',
      ],
      default: 'Pending',
    },

    // Quoting & Assigned Construction Partner
    quotingPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'ConstructionPartner', default: null },
    assignedPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'ConstructionPartner', default: null },
    partnerAcceptanceStatus: {
      type: String,
      enum: ['PENDING_PARTNER_ACCEPTANCE', 'ACCEPTED_ACTIVE', 'DECLINED', null],
      default: null,
    },
    assignedDate: { type: Date, default: null },
    mobilizationDate: { type: String, default: '' },
    priority: { type: String, enum: ['NORMAL', 'HIGH', 'URGENT'], default: 'NORMAL' },
    adminNote: { type: String, default: '' },

    // Partner 3-Tier BOQ & Financials
    selectedTier: { type: String, enum: ['base', 'medium', 'exclusive'], default: 'medium' },
    evaluatedBudget: { type: Number, default: null },
    serviceChargePercent: { type: Number, default: 12.5 },
    consultantRemarks: { type: String, default: '' },
    quoteReferenceCode: { type: String, default: '' },
    quoteSubmittedAt: { type: Date, default: null },
    boqPdfUrl: { type: String, default: '' },
    tiers: {
      base: { type: tierSchema, default: null },
      medium: { type: tierSchema, default: null },
      exclusive: { type: tierSchema, default: null },
    },

    // Escrow & Construction Progress
    fundedAmount: { type: Number, default: 0, min: 0 },
    settledPartnerAmount: { type: Number, default: 0, min: 0 },
    sitePaidAmount: { type: Number, default: 0, min: 0 },
    completionPercentage: { type: Number, default: 0, min: 0, max: 100 },
    currentPhase: { type: String, default: 'Awaiting Partner Assignment' },
    transactions: [escrowTransactionSchema],
    siteUpdates: [siteUpdateSchema],
  },
  { timestamps: true }
);

// Phase 2 Indexes
buildProjectSchema.index({ client: 1, createdAt: -1 });
buildProjectSchema.index({ status: 1, createdAt: -1 });
buildProjectSchema.index({ quotingPartner: 1, status: 1, createdAt: -1 });
buildProjectSchema.index({ assignedPartner: 1, status: 1, createdAt: -1 });
buildProjectSchema.index({ 'transactions.receiptRef': 1 }, { unique: true, sparse: true });

export default mongoose.model('BuildProject', buildProjectSchema);