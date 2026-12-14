import mongoose from 'mongoose';

const materialItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const maintenanceTicketSchema = new mongoose.Schema(
  {
    ticketId: { type: String, required: true, unique: true, index: true }, // e.g. MNT-2026-1042
    jobId: { type: String, required: true, unique: true, index: true },    // e.g. JOB-PLM-882
    assignmentId: { type: String, default: '' },                           // e.g. ASN-2026-051

    // Linked Entities
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    activity: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', required: true, index: true },
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    assignedWorker: { type: mongoose.Schema.Types.ObjectId, ref: 'Workforce', default: null, index: true },

    // Snapshots for fast rendering
    tenantName: { type: String, required: true },
    tenantEmail: { type: String, default: '' },
    tenantPhone: { type: String, default: '' },
    propertyTitle: { type: String, required: true },
    propertyAddress: { type: String, required: true },

    // Issue Details
    tradeKey: { type: String, required: true, lowercase: true, trim: true }, // plumbing, electrical, hvac, sanitation, carpentry
    issueCategory: { type: String, required: true },
    urgency: {
      type: String,
      enum: ['NORMAL', 'HIGH', 'URGENT'],
      default: 'NORMAL',
    },
    description: { type: String, required: true },
    tenantFaultPhotos: [{ type: String }],

    // Admin Dispatch Metadata
    priority: {
      type: String,
      enum: ['NORMAL', 'HIGH', 'URGENT'],
      default: 'NORMAL',
    },
    scheduledDate: { type: String, default: '' },
    adminNote: { type: String, default: '' },
    acceptedByAdminAt: { type: Date, default: null },
    dispatchedAt: { type: Date, default: null },

    // Master Lifecycle Status
    status: {
      type: String,
      enum: [
        'SUBMITTED',                    // Tenant submitted; awaiting Admin acceptance
        'ACCEPTED_AWAITING_DISPATCH',   // Admin accepted; ready on Assign Service Agent
        'DISPATCHED_PENDING_WORKER',    // Dispatched; awaiting specialist acceptance
        'ON_SITE_INSPECTION',           // Specialist accepted; inspecting & building quote
        'QUOTED_PENDING_MATERIAL_PAY',  // Static gate: waiting for Admin call + Finance material payout
        'MATERIAL_FUNDED_PURCHASING',   // Material fee paid; specialist buying & uploading receipts
        'EXECUTING_WORK',               // Receipts submitted; specialist performing repair
        'AWAITING_ADMIN_SIGN_OFF',      // Before/After photos uploaded; awaiting Admin call to tenant
        'COMPLETED_AND_PAID',           // Admin verified; caution deducted & workmanship auto-paid
        'REJECTED_BY_ADMIN',
      ],
      default: 'SUBMITTED',
      index: true,
    },

    // Field Worker Stage 1 & 2: Inspection & Quotation
    agentInspectionPhotos: [{ type: String }],
    materialItems: [materialItemSchema],
    materialSubtotal: { type: Number, default: 0 },
    grossWorkmanship: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 },       // 5% of grossWorkmanship
    netWorkmanship: { type: Number, default: 0 },    // 95% of grossWorkmanship
    inspectionNotes: { type: String, default: '' },

    // Material Fee Disbursement Tracking
    materialFeeStatus: {
      type: String,
      enum: ['NOT_REQUESTED', 'PENDING_FINANCE', 'MATERIAL_FEE_PAID'],
      default: 'NOT_REQUESTED',
    },
    materialFinanceRequestId: { type: String, default: '' },
    materialPaidAt: { type: Date, default: null },

    // Field Worker Stage 3: Store Receipts & Purchased Items
    receiptPhotos: [{ type: String }],
    purchasedItemsPhotos: [{ type: String }],
    purchaseNotes: { type: String, default: '' },

    // Field Worker Stage 4 & 5: Before/After Proof & Auto-Completion
    beforePhoto: { type: String, default: '' },
    afterPhoto: { type: String, default: '' },
    executionNotes: { type: String, default: '' },
    completionStatus: {
      type: String,
      enum: ['IN_PROGRESS', 'AWAITING_ADMIN_CALL_SIGN_OFF', 'COMPLETED_AND_PAID'],
      default: 'IN_PROGRESS',
    },
    completedAt: { type: Date, default: null },
    cautionDeductedTotal: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const MaintenanceTicket = mongoose.model('MaintenanceTicket', maintenanceTicketSchema);
export default MaintenanceTicket;