import mongoose from 'mongoose';

const legalWithdrawalSchema = new mongoose.Schema(
  {
    counsel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LegalCounsel',
      required: true,
    },
    requestId: {
      type: String,
      required: true,
      unique: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    bankDetails: {
      bankName: { type: String, required: true },
      accountNumber: { type: String, required: true },
      accountName: { type: String, required: true },
    },
    status: {
      type: String,
      enum: ['AWAITING_ADMIN_APPROVAL', 'APPROVED_PAID', 'REJECTED'],
      default: 'AWAITING_ADMIN_APPROVAL',
    },
    note: {
      type: String,
      default: 'Routed to Finance Portal for payment authorization',
    },
  },
  { timestamps: true }
);

export const LegalWithdrawal = mongoose.model('LegalWithdrawal', legalWithdrawalSchema);