// models/user/Activity.model.js
// Your model, unchanged except for the blocks marked ADDED.
import mongoose from 'mongoose';

const lawyerSchema = new mongoose.Schema(
  {
    counsel: { type: mongoose.Schema.Types.ObjectId, ref: 'LegalCounsel', default: null }, // ADDED
    name: { type: String, trim: true, default: '' },
    firm: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
  },
  { _id: false }
);

const activitySchema = new mongoose.Schema(
  {
    activityId: { type: String, required: true, unique: true }, // e.g. ACT-LK3F9A-1B2C3D
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },

    kind: { type: String, enum: ['Purchase', 'Rental', 'Short-Let'], required: true },

    // Snapshot so the ledger stays correct even if the listing is edited later
    title: { type: String, required: true },
    location: { type: String, default: '' },
    image: { type: String, default: '' },
    category: { type: String, enum: ['residential', 'commercial', 'land', 'shortlet'], required: true },
    listingType: { type: String, enum: ['Sale', 'Rent', 'Shortlet'], required: true },

    // Money
    propertyPrice: { type: Number, required: true },
    agencyFee: { type: Number, default: 0 },
    cautionFee: { type: Number, default: 0 },
    totalPaid: { type: Number, required: true },
    // Agency fee split: listing agent's share (credited to agent wallet) and AsaMaria's cut
    platformFee: { type: Number, default: 0 },
    agentEarning: { type: Number, default: 0 },
    agentCredited: { type: Boolean, default: false },
    paymentRef: { type: String, required: true },

    status: { type: String, enum: ['In Escrow', 'Active', 'Completed', 'Cancelled'], default: 'In Escrow' },

    // Agent + lawyer assignment (rentals: automatic request; purchases: user requests)
    assignmentStatus: { type: String, enum: ['Not Requested', 'Pending', 'Assigned'], default: 'Not Requested' },
    assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', default: null },
    lawyer: { type: lawyerSchema, default: () => ({}) },

    // Legal fee: set by AsaMaria when the lawyer is assigned, payable from the ledger
    legalFee: { type: Number, default: 0, min: 0 },
    legalFeeStatus: { type: String, enum: ['Awaiting Lawyer', 'Unpaid', 'Paid'], default: 'Awaiting Lawyer' },
    legalFeePaidAt: { type: Date },
    // AsaMaria's 5% cut of a percentage-based legal fee, written when the client pays (0 for flat fees)
    legalPlatformFee: { type: Number, default: 0 },

    // ADDED: legal assignment / negotiation tracking
    legalFeePercent: { type: Number, default: null },
    directive: { type: mongoose.Schema.Types.ObjectId, ref: 'Directive', default: null },
    negotiation: {
      status: { type: String, enum: ['not_started', 'in_progress', 'agreed'], default: 'not_started' },
      agreedRate: { type: Number, default: null },
    },
    legalRequestedAt: { type: Date },
    legalAssignedAt: { type: Date },

    // Optional (short-lets): digital key details set by the host/agent
    accessPass: {
      passCode: { type: String, default: '' },
      wifiPass: { type: String, default: '' },
      qrValue: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Activity', activitySchema);