import mongoose from 'mongoose';

const shippingZoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    states: { type: [String], default: [] },
    pincodes: { type: [String], default: [] },
    flatRateMinor: { type: Number, required: true, min: 0 },
    freeAboveMinor: { type: Number, default: null, min: 0 },
    estimatedDays: { type: String, default: '3–5 business days' },
    courierPartner: { type: String, default: 'Studio Express' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const ShippingZone = mongoose.models.ShippingZone || mongoose.model('ShippingZone', shippingZoneSchema);
