import mongoose from 'mongoose';

const reservationItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variant: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant', default: null },
    qtyScaled: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const stockReservationSchema = new mongoose.Schema(
  {
    sessionId: { type: String, default: '', index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null, index: true },
    items: { type: [reservationItemSchema], required: true },
    status: {
      type: String,
      enum: ['active', 'committed', 'released', 'expired'],
      default: 'active',
      index: true,
    },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

export const StockReservation = mongoose.models.StockReservation || mongoose.model('StockReservation', stockReservationSchema);
