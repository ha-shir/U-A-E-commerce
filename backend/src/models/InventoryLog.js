import mongoose from 'mongoose';

const inventoryLogSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    variant: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant', default: null, index: true },
    type: {
      type: String,
      enum: ['adjustment', 'reservation', 'release', 'deduction', 'restock', 'return_restock'],
      required: true,
      index: true,
    },
    deltaScaled: { type: Number, required: true },
    balanceAfterScaled: { type: Number, required: true },
    referenceType: { type: String, default: '' },
    referenceId: { type: String, default: '' },
    note: { type: String, default: '' },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const InventoryLog = mongoose.models.InventoryLog || mongoose.model('InventoryLog', inventoryLogSchema);
