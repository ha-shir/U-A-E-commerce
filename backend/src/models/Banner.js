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
    title: { type: String, required: true, trim: true, maxlength: 140 },
    eyebrow: { type: String, default: '', trim: true, maxlength: 120 },
    heading: { type: String, required: true, trim: true, maxlength: 220 },
    highlightedHeading: { type: String, default: '', trim: true, maxlength: 160 },
    subheading: { type: String, default: '', trim: true, maxlength: 220 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    ctaLabel: { type: String, default: 'Explore Collections', trim: true, maxlength: 80 },
    ctaLink: { type: String, default: '/collections/all', trim: true, maxlength: 240 },
    secondaryCtaLabel: { type: String, default: '', trim: true, maxlength: 80 },
    secondaryCtaLink: { type: String, default: '', trim: true, maxlength: 240 },
    desktopImage: { type: imageSubSchema, required: true },
    mobileImage: { type: imageSubSchema, default: null },
    desktopPosition: { type: String, default: 'object-center' },
    mobilePosition: { type: String, default: 'object-center' },
    overlayOpacity: { type: Number, default: 85, min: 0, max: 100 },
    contentAlignment: {
      type: String,
      enum: ['left', 'center', 'right'],
      default: 'left',
    },
    displayOrder: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Banner = mongoose.models.Banner || mongoose.model('Banner', bannerSchema);
