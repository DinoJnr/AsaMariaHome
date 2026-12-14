import mongoose from 'mongoose';

const contactInquirySchema = new mongoose.Schema(
  {
    inquiryId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    propertyType: { type: String, default: 'General Inquiry' },
    budget: { type: String, default: 'N/A' },
    location: { type: String, default: 'N/A' },
    message: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'SORTED'], default: 'PENDING', index: true },
    replyHistory: [
      {
        date: { type: String },
        sender: { type: String },
        text: { type: String },
      },
    ],
  },
  { timestamps: true }
);

export const ContactInquiry = mongoose.model('ContactInquiry', contactInquirySchema);
export default ContactInquiry;