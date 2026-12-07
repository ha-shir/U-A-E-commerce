import mongoose from 'mongoose';

const variantColorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hex: { type: String, required: true, trim: true },
    textureUrl: { type: String, default: '', trim: true },
    previewImage: { type: String, default: '', trim: true },
  },
  { _id: true }
);

const fabricVariantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    modelUrl: { type: String, default: '', trim: true },
    textureUrl: { type: String, default: '', trim: true },
    previewImage: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    fabricType: {
      type: String,
      enum: ['silk', 'organza', 'cotton', 'georgette', 'embroidered', 'designer'],
      default: 'silk',
    },
    colors: { type: [variantColorSchema], default: [] },
    linkedProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    linkedCollectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Collection', default: null },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const fabricShowcaseSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    eyebrow: { type: String, default: 'THE ART OF FABRIC', trim: true },
    title: { type: String, default: 'Experience Every Detail.', trim: true },
    subtitle: { type: String, default: '', trim: true },
    description: {
      type: String,
      default: 'Discover the beauty, texture and elegance of our fabrics from every angle.',
      trim: true,
    },
    isActive: { type: Boolean, default: true },
    desktopBackground: { type: String, default: '#F8F5EF', trim: true },
    mobileBackground: { type: String, default: '#F8F5EF', trim: true },
    modelUrl: { type: String, default: '', trim: true },
    fallbackImage: { type: String, default: '/images/brand-story.jpg', trim: true },
    variants: { type: [fabricVariantSchema], default: [] },
    defaultVariant: { type: String, default: 'silk', trim: true },
    defaultColor: { type: String, default: 'Warm Ivory', trim: true },
    autoRotate: { type: Boolean, default: true },
    rotationSpeed: { type: Number, default: 0.45, min: 0.05, max: 3 },
    ctaLabel: { type: String, default: 'Explore Fabrics', trim: true },
    ctaUrl: { type: String, default: '/collections/fabrics', trim: true },
    displayOrder: { type: Number, default: 2 },
  },
  { timestamps: true }
);

export const FabricShowcase = mongoose.models.FabricShowcase || mongoose.model('FabricShowcase', fabricShowcaseSchema);
