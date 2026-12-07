import mongoose from 'mongoose';

const homepageSectionSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      enum: [
        'announcement',
        'hero',
        'categories',
        'new_arrivals',
        'featured_collections',
        'dyeable',
        'accessories_showcase',
        'brand_story',
        'promo_banner',
      ],
      index: true,
    },
    title: { type: String, default: '', trim: true },
    eyebrow: { type: String, default: '', trim: true },
    subtitle: { type: String, default: '', trim: true },
    body: { type: String, default: '', trim: true },
    paragraphs: { type: [String], default: [] },
    ctaLabel: { type: String, default: '', trim: true },
    ctaLink: { type: String, default: '', trim: true },
    secondaryCtaLabel: { type: String, default: '', trim: true },
    secondaryCtaLink: { type: String, default: '', trim: true },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    isVisible: { type: Boolean, default: true },
    isPublished: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const HomepageSection = mongoose.models.HomepageSection || mongoose.model('HomepageSection', homepageSectionSchema);
