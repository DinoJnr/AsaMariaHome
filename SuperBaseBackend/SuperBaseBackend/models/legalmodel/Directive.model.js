import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    name: String,
    size: String,
    url: String,
    path: String,
    source: { type: String, default: 'COUNSEL' },
  },
  { _id: false }
);

const feeOfferSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['PERCENT', 'FLAT'], default: 'PERCENT' },
    propertyValue: Number,
    totalPercent: Number,
    firmPercent: Number,
    platformPercent: Number,
    totalAmount: Number,
    firmAmount: Number,
    platformAmount: Number,
    flatAmount: Number,
  },
  { _id: false }
);

const directiveSchema = new mongoose.Schema(
  {
    directiveId: { type: String, required: true, unique: true },
    deedNumber: { type: String, default: '' }, // e.g. DEED-2026-SM-01
    surveyPlanNo: { type: String, default: '' }, // e.g. LA/2026/SP/9920
    kind: { type: String, enum: ['DIRECTIVE', 'TITLE_SEARCH'], default: 'DIRECTIVE', index: true },
    status: {
      type: String,
      enum: ['PENDING_ACCEPTANCE', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'],
      default: 'PENDING_ACCEPTANCE',
      index: true,
    },

    activity: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', required: true, index: true },
    counsel: { type: mongoose.Schema.Types.ObjectId, ref: 'LegalCounsel', required: true, index: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    title: { type: String, required: true },
    docType: { type: String, default: 'Legal Documentation' },
    propertyRef: { type: String, default: '' },
    propertyValue: { type: Number, default: 0 },
    clientName: { type: String, default: '' },
    clientEmail: { type: String, default: '' },
    clientPhone: { type: String, default: '' },
    pickupAgent: { type: String, default: '' },
    priority: { type: String, enum: ['NORMAL', 'HIGH', 'URGENT'], default: 'NORMAL' },
    dueDate: { type: Date },
    instructionNote: { type: String, default: '' },
    minRate: { type: Number, default: 5 },

    feeOffer: feeOfferSchema,
    attachments: [attachmentSchema],

    titleType: String,
    titleNumber: String,
    registryLocation: String,
    outcomeStatus: { type: String, enum: ['PENDING_SEARCH', 'VERIFIED_CLEAN', 'ENCUMBERED'] },
    riskLevel: { type: String, enum: ['LOW', 'HIGH'] },
    findings: {
      registeredOwner: { type: String, default: '' },
      governorConsentStatus: { type: String, default: '' },
      encumbrances: { type: String, default: '' },
      courtCaveats: { type: String, default: '' },
    },
    searchNotes: { type: String, default: '' },

    acceptedAt: Date,
    rejectedAt: Date,
    rejectionReason: { type: String, default: '' },
    deliveredAt: Date,
    deliveredTo: String,
  },
  { timestamps: true }
);

export const Directive = mongoose.model('Directive', directiveSchema);