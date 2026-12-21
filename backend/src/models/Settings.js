import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    brandName: { type: String, default: 'U & A CREATIONS' },
    brandTagline: { type: String, default: 'by Angel Rose · Curated Textiles, Laces & Tailoring Finishes' },
    logo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    favicon: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    contactPhone: { type: String, default: '+91 9544233917' },
    whatsappNumber: { type: String, default: '919544233917' },
    whatsappEnabled: { type: Boolean, default: true },
    whatsappOnlyMode: { type: Boolean, default: false },
    email: { type: String, default: 'ua.creations01@gmail.com' },
    address: { type: String, default: 'Thrissur, Kerala, India' },
    hours: { type: String, default: 'Mon – Sat · 10 AM to 6 PM' },
    socialLinks: {
      instagram: {
        type: String,
        default: 'https://www.instagram.com/u_a_creations_by_angel_rose?gwpx=NWRrc256YXFyemJ6',
      },
      facebook: { type: String, default: 'https://www.facebook.com/share/1CUFYXA79U/' },
      pinterest: { type: String, default: 'https://pin.it/1JytXSmcB' },
      youtube: { type: String, default: 'https://youtube.com/@u_a_creations_by_angel_rose?si=ItrTssec8rZgLgfm' },
    },
    currencyCode: { type: String, default: 'INR' },
    currencySymbol: { type: String, default: '₹' },
    upiId: { type: String, default: '' },
    upiQrImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    shippingEnabled: { type: Boolean, default: true },
    flatShippingMinor: { type: Number, default: 15000 },
    freeShippingAboveMinor: { type: Number, default: 250000 },
    taxRatePercent: { type: Number, default: 5 },
    paymentMethods: {
      cod: { type: Boolean, default: true },
      razorpay: { type: Boolean, default: false },
    },
    reviewsEnabled: { type: Boolean, default: true },
    charityTotal: { type: Number, default: 0, min: 0 },
    charityResetAt: { type: Date, default: null },
    lastCharityCollectedAmount: { type: Number, default: 0, min: 0 },
    lastCharityClearedAt: { type: Date, default: null },
    privacyPolicy: {
      type: String,
      default: 'We collect only the contact and order details required to fulfill studio enquiries and deliveries.',
    },
    termsConditions: {
      type: String,
      default: 'Cut-to-length fabrics, laces, and linings are measured accurately prior to dispatch.',
    },
    shippingPolicy: {
      type: String,
      default: 'Cut-to-length orders are inspected and dispatched within 2–3 business days.',
    },
    returnPolicy: {
      type: String,
      default: 'Cut-to-order textiles are eligible for return only in the event of a defect reported within 48 hours.',
    },
    seoTitle: { type: String, default: 'MAISON ÉTOFFE — Bespoke Fabrics, Laces & Tailoring Accessories' },
    seoDescription: {
      type: String,
      default: 'Discover premium fabrics, intricate laces, essential linings, and curated tailoring accessories.',
    },
  },
  { timestamps: true }
);

export const Settings = mongoose.models.Settings || mongoose.model('Settings', settingsSchema);
