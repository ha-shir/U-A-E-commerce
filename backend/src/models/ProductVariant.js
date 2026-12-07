import mongoose from 'mongoose';

const productVariantSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    attributes: {
      color: { type: String, trim: true, default: '' },
      colorHex: { type: String, trim: true, default: '' },
      material: { type: String, trim: true, default: '' },
      fabricWidth: { type: String, trim: true, default: '' },
      pattern: { type: String, trim: true, default: '' },
      packSize: { type: String, trim: true, default: '' },
    },
    combinationKey: { type: String, required: true },
    priceMinor: { type: Number, required: true, min: 0 },
    stockScaled: { type: Number, required: true, default: 0, min: 0 },
    reservedScaled: { type: Number, required: true, default: 0, min: 0 },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productVariantSchema.index({ product: 1, combinationKey: 1 }, { unique: true });

export const ProductVariant = mongoose.models.ProductVariant || mongoose.model('ProductVariant', productVariantSchema);
