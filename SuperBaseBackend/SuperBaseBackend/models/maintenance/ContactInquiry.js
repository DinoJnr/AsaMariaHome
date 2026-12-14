const mongoose = require('mongoose');

const contactInquirySchema = new mongoose.Schema(
  {
    inquiryId: { type: String, required: true, unique: true }, // e.g., CNT-2026-101
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: '' },
    propertyType: { type: String, default: 'General Inquiry' },
    budget: { type: String, default: 'N/A' },
    location: { type: String, default: 'N/A' },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ['PENDING', 'SORTED'],
      default: 'PENDING',
    },
    replyHistory: [
      {
        date: { type: String },
        sender: { type: String, default: 'AsaMaria Desk Marketer' },
        text: { type: String },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ContactInquiry', contactInquirySchema);