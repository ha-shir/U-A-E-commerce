import mongoose from 'mongoose';

const enquiryItemSchema = new mongoose.Schema(
  {
    productId: { type: String, default: '' },
    productName: { type: String, required: true, trim: true },
    quantity: { type: Number, default: 1 },
    unit: { type: String, default: 'meter' },
    colorName: { type: String, default: 'Standard' },
    lineTotal: { type: Number, default: 0 },
  },
  { _id: false }
);

const whatsappEnquirySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, default: '', trim: true },
    customerPhone: { type: String, default: '', trim: true },
    location: { type: String, default: '', trim: true },
    items: { type: [enquiryItemSchema], default: [] },
    totalAmount: { type: Number, default: 0 },
    source: {
      type: String,
      enum: ['checkout', 'product_enquiry'],
      default: 'checkout',
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
    isRead: { type: Boolean, default: false, index: true },
    charityCounted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const WhatsappEnquiry = mongoose.models.WhatsappEnquiry || mongoose.model('WhatsappEnquiry', whatsappEnquirySchema);
