import mongoose from 'mongoose';

const refundSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
    razorpayRefundId: { type: String, default: '' },
    amountMinor: { type: Number, required: true, min: 1 },
    reason: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'processed', 'failed'],
      default: 'pending',
    },
    restockInspected: { type: Boolean, default: false },
    restockedAt: { type: Date, default: null },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const Refund = mongoose.models.Refund || mongoose.model('Refund', refundSchema);
