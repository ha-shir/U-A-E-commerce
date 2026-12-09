import { Coupon } from '../models/Coupon.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { toMinorUnits, fromMinorUnits } from '../utils/precision.js';
import { recordAuditLog } from '../services/auditService.js';

export const listCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  return sendSuccess(res, {
    coupons: coupons.map((c) => ({
      ...c.toObject(),
      minOrderAmount: fromMinorUnits(c.minOrderMinor),
      maxDiscountAmount: c.maxDiscountMinor !== null ? fromMinorUnits(c.maxDiscountMinor) : null,
    })),
  });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const b = req.body;
  const coupon = await Coupon.create({
    code: b.code.toUpperCase().trim(),
    description: b.description,
    type: b.type,
    value: b.value,
    minOrderMinor: toMinorUnits(b.minOrderAmount || 0),
    maxDiscountMinor:
      b.maxDiscountAmount !== null && b.maxDiscountAmount !== undefined
        ? toMinorUnits(b.maxDiscountAmount)
        : null,
    validFrom: new Date(b.validFrom),
    validUntil: new Date(b.validUntil),
    usageLimit: b.usageLimit,
    perCustomerLimit: b.perCustomerLimit,
    applicableProducts: b.applicableProducts,
    applicableCategories: b.applicableCategories,
    isActive: b.isActive,
  });

  await recordAuditLog({
    req,
    action: 'CREATE_COUPON',
    resourceType: 'Coupon',
    resourceId: coupon._id,
    summary: `Created coupon ${coupon.code}`,
  });

  return sendSuccess(res, { coupon }, 'Coupon created', 201);
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const b = req.body;
  const updates = { ...b };
  if (b.code) updates.code = b.code.toUpperCase().trim();
  if (b.minOrderAmount !== undefined) updates.minOrderMinor = toMinorUnits(b.minOrderAmount);
  if (b.maxDiscountAmount !== undefined) {
    updates.maxDiscountMinor = b.maxDiscountAmount !== null ? toMinorUnits(b.maxDiscountAmount) : null;
  }
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  return sendSuccess(res, { coupon }, 'Coupon updated');
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  return sendSuccess(res, null, 'Coupon deleted');
});

export const validateCouponCode = asyncHandler(async (req, res) => {
  const rawCode = String(req.body?.code || '').toUpperCase().trim();
  const subtotal = Number(req.body?.subtotal) || 0;
  if (!rawCode) {
    throw new ApiError(400, 'Please enter a coupon code');
  }

  const coupon = await Coupon.findOne({ code: rawCode, isActive: true });
  if (!coupon) {
    throw new ApiError(404, 'Invalid or inactive coupon code');
  }

  const now = new Date();
  if (coupon.validFrom && now < coupon.validFrom) {
    throw new ApiError(400, 'This coupon is not active yet');
  }
  if (coupon.validUntil && now > coupon.validUntil) {
    throw new ApiError(400, 'This coupon has expired');
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'Coupon usage limit reached');
  }

  const subtotalMinor = toMinorUnits(subtotal);
  if (coupon.minOrderMinor && subtotalMinor < coupon.minOrderMinor) {
    throw new ApiError(
      400,
      `Minimum order of ₹${fromMinorUnits(coupon.minOrderMinor)} required for this coupon`
    );
  }

  let discountMinor = 0;
  if (coupon.type === 'percentage') {
    discountMinor = Math.round((subtotalMinor * coupon.value) / 100);
    if (coupon.maxDiscountMinor !== null && coupon.maxDiscountMinor !== undefined) {
      discountMinor = Math.min(discountMinor, coupon.maxDiscountMinor);
    }
  } else {
    discountMinor = Math.min(subtotalMinor, toMinorUnits(coupon.value));
  }

  return sendSuccess(res, {
    coupon: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discountAmount: fromMinorUnits(discountMinor),
    },
  });
});
