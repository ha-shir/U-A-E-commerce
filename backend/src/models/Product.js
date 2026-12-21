import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    isPrimary: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const colorVariantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hex: { type: String, default: '#F4EFE6', trim: true },
    sku: { type: String, default: '', uppercase: true, trim: true },
    priceMinor: { type: Number, default: null, min: 0 },
    images: { type: [productImageSchema], default: [] },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    mainCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    shortDescription: { type: String, default: '', trim: true, maxlength: 320 },
    description: { type: String, default: '', trim: true },
    images: { type: [productImageSchema], default: [] },
    colorVariants: { type: [colorVariantSchema], default: [] },
    regularPriceMinor: { type: Number, required: true, min: 0 },
    salePriceMinor: { type: Number, default: null, min: 0 },
    sellingUnit: {
      type: String,
      enum: ['meter', 'piece', 'pack', 'scoop', 'roll', 'gram', 'kilogram', 'other'],
      default: 'meter',
    },
    customUnitLabel: { type: String, default: '', trim: true },
    material: { type: String, default: '', trim: true },
    fabricWidth: { type: String, default: '', trim: true },
    color: { type: String, default: '', trim: true },
    colorHex: { type: String, default: '', trim: true },
    pattern: { type: String, default: '', trim: true },
    careInstructions: { type: String, default: '', trim: true },
    // Fixed-point scaled by 1000 (1.5 meters = 1500)
    stockScaled: { type: Number, required: true, default: 0, min: 0 },
    reservedScaled: { type: Number, required: true, default: 0, min: 0 },
    minOrderScaled: { type: Number, required: true, default: 1000, min: 1 },
    incrementScaled: { type: Number, required: true, default: 1000, min: 1 },
    lowStockThresholdScaled: { type: Number, required: true, default: 5000, min: 0 },
    hasVariants: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isTrending: { type: Boolean, default: false, index: true },
    isDyeable: { type: Boolean, default: false, index: true },
    hasWatermark: { type: Boolean, default: true },
    isVisible: { type: Boolean, default: true, index: true },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
      index: true,
    },
    seoTitle: { type: String, default: '', trim: true },
    seoDescription: { type: String, default: '', trim: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', shortDescription: 'text', material: 'text', sku: 'text' });

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
