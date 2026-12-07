import mongoose from 'mongoose';

const imageSubSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    eyebrow: { type: String, default: '', trim: true },
    heading: { type: String, required: true, trim: true },
    subheading: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    ctaLabel: { type: String, default: 'Explore Collections', trim: true },
    ctaLink: { type: String, default: '/collections/fabrics', trim: true },
    desktopImage: { type: imageSubSchema, required: true },
    mobileImage: { type: imageSubSchema, default: null },
    desktopPosition: { type: String, default: 'object-center' },
    mobilePosition: { type: String, default: 'object-center' },
    displayOrder: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Banner = mongoose.models.Banner || mongoose.model('Banner', bannerSchema);
