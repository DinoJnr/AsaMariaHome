import crypto from "crypto";
import mongoose from "mongoose";

// Subdocument Schema for Inspections / Leads
const inspectionSubSchema = new mongoose.Schema(
  {
    inspectionId: {
      type: String,
      default: () => `INSP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    inquiryType: {
      type: String,
      default: "Physical Inspection",
    },
    message: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["New", "In Progress", "Scheduled", "Closed"],
      default: "New",
    },
    preferredDate: {
      type: String,
      default: "Flexible",
    },
    notes: {
      type: String,
      default: "",
    },
    replies: [
      {
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        message: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const propertySchema = new mongoose.Schema(
  {
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      required: [true, "Agent ID is required to list a property"],
    },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["residential", "commercial", "land", "shortlet"],
      required: true,
    },
    listingType: {
      type: String,
      enum: ["Sale", "Rent", "Shortlet"],
      default: "Sale",
      required: true,
    },
    location: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: [0, "Price cannot be negative"] },
    description: { type: String, default: "" },

    agencyFeePercentage: {
      type: Number,
      default: 9,
      min: [0, "Percentage cannot be negative"],
      max: [9, "Agreed percentage cannot exceed the maximum 9% threshold"],
    },

    isListed: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["Active", "Under Escrow", "Draft", "Unlisted", "Sold / Rented"],
      default: "Active",
    },

    bedrooms: { type: Number, default: 3, min: 0 },
    bathrooms: { type: Number, default: 3, min: 0 },
    furnishing: {
      type: String,
      enum: ["furnished", "semi-furnished", "un-furnished"],
      default: "semi-furnished",
    },
    spaceSqFt: { type: Number, min: 0 },
    floors: { type: Number, min: 0 },
    parkingSpaces: { type: Number, min: 0 },
    plotSize: { type: String, default: "" },
    titleDocument: { type: String, default: "C of O" },
    features: [{ type: String }],
    images: [{ type: String }],

    views: { type: Number, default: 0, min: 0 },
    leads: { type: Number, default: 0, min: 0 },

    // EMBEDDED INSPECTION SUBDOCUMENTS
    inspections: [inspectionSubSchema],
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Phase 2 Indexes
propertySchema.index({ isListed: 1, status: 1, createdAt: -1 });
propertySchema.index({ agent: 1, status: 1, createdAt: -1 });
propertySchema.index({ category: 1, listingType: 1, state: 1, city: 1, price: 1 });
propertySchema.index({ "inspections.inspectionId": 1 });
propertySchema.index({ "inspections.client": 1 });

propertySchema.virtual("commissionRate").get(function () {
  return this.agencyFeePercentage;
});

propertySchema.virtual("feeBreakdown").get(function () {
  const propertyPrice = this.price || 0;
  const rawRate = this.agencyFeePercentage ?? 9;
  const agreedRate = Math.min(Math.max(rawRate, 0), 9);

  const totalAgencyFee = Math.round(((propertyPrice * agreedRate) / 100) * 100) / 100;
  const platformCharge = Math.round(totalAgencyFee * 0.05 * 100) / 100;
  const agentNetEarnings = Math.round((totalAgencyFee - platformCharge) * 100) / 100;

  return {
    propertyPrice,
    agreedPercentage: agreedRate,
    totalAgencyFee,
    platformCharge,
    agentNetEarnings,
    effectivePlatformPercent: Number((agreedRate * 0.05).toFixed(4)),
    effectiveAgentPercent: Number((agreedRate * 0.95).toFixed(4)),
  };
});

export const Property = mongoose.model("Property", propertySchema);
export default Property;