import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { ProductVariant } from '../models/ProductVariant.js';
import { Coupon } from '../models/Coupon.js';
import { Settings } from '../models/Settings.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import {
  toScaledQty,
  fromScaledQty,
  fromMinorUnits,
  isValidIncrement,
  calculateLineTotalMinor,
} from '../utils/precision.js';

async function getOrCreateCart(req) {
  const guestId = req.headers['x-guest-id'] || req.cookies?.guestId || '';
  if (req.user) {
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });
    return cart;
  }
  if (!guestId) {
    throw new ApiError(400, 'Guest session ID (x-guest-id) or login required', 'CART_IDENTITY_REQUIRED');
  }
  let cart = await Cart.findOne({ guestId });
  if (!cart) cart = await Cart.create({ guestId, items: [] });
  return cart;
}

export async function calculateCartSummary(cart, pincode = '') {
  const settings = (await Settings.findOne({ key: 'default' })) || {
    flatShippingMinor: 15000,
    freeShippingAboveMinor: 250000,
    taxRatePercent: 5,
  };

  let subtotalMinor = 0;
  const detailedItems = [];

  for (const item of cart.items) {
    const product = await Product.findById(item.product);
    if (!product || product.status !== 'published') continue;

    let unitPriceMinor =
      product.salePriceMinor !== null && product.salePriceMinor !== undefined
        ? product.salePriceMinor
        : product.regularPriceMinor;
    let availableScaled = product.stockScaled - product.reservedScaled;
    let variantObj = null;

    if (item.variant) {
      const variant = await ProductVariant.findById(item.variant);
      if (!variant || !variant.isActive) continue;
      unitPriceMinor = variant.priceMinor;
      availableScaled = variant.stockScaled - variant.reservedScaled;
      variantObj = variant;
    }

    const lineTotalMinor = calculateLineTotalMinor(unitPriceMinor, fromScaledQty(item.quantityScaled));
    subtotalMinor += lineTotalMinor;

    detailedItems.push({
      id: item._id,
      product: {
        id: product._id,
        name: product.name,
        slug: product.slug,
        sellingUnit: product.sellingUnit,
        image: product.images?.[0]?.url || '',
        minOrderQuantity: fromScaledQty(product.minOrderScaled),
        quantityIncrement: fromScaledQty(product.incrementScaled),
      },
      variant: variantObj
        ? {
            id: variantObj._id,
            sku: variantObj.sku,
            attributes: variantObj.attributes,
          }
        : null,
      selectedColor: item.selectedColor,
      quantity: fromScaledQty(item.quantityScaled),
      unitPrice: fromMinorUnits(unitPriceMinor),
      lineTotal: fromMinorUnits(lineTotalMinor),
      availableQuantity: Math.max(0, fromScaledQty(availableScaled)),
      inStock: availableScaled >= item.quantityScaled,
    });
  }

  let discountMinor = 0;
  let appliedCoupon = null;
  if (cart.couponCode) {
    const now = new Date();
    const coupon = await Coupon.findOne({
      code: cart.couponCode,
      isActive: true,
      validFrom: { $lte: now },
      validUntil: { $gte: now },
    });
    if (coupon && subtotalMinor >= coupon.minOrderMinor) {
      if (coupon.type === 'percentage') {
        discountMinor = Math.round((subtotalMinor * coupon.value) / 100);
        if (coupon.maxDiscountMinor !== null) {
          discountMinor = Math.min(discountMinor, coupon.maxDiscountMinor);
        }
      } else {
        discountMinor = Math.min(subtotalMinor, coupon.value * 100);
      }
      appliedCoupon = coupon.code;
    }
  }

  const afterDiscountMinor = Math.max(0, subtotalMinor - discountMinor);
  const shippingMinor =
    afterDiscountMinor === 0 ||
    (settings.freeShippingAboveMinor && afterDiscountMinor >= settings.freeShippingAboveMinor)
      ? 0
      : settings.flatShippingMinor || 0;

  const taxMinor = Math.round((afterDiscountMinor * (settings.taxRatePercent || 0)) / 100);
  const totalMinor = afterDiscountMinor + shippingMinor + taxMinor;

  return {
    items: detailedItems,
    couponCode: appliedCoupon,
    subtotal: fromMinorUnits(subtotalMinor),
    discount: fromMinorUnits(discountMinor),
    shipping: fromMinorUnits(shippingMinor),
    tax: fromMinorUnits(taxMinor),
    total: fromMinorUnits(totalMinor),
    subtotalMinor,
    discountMinor,
    shippingMinor,
    taxMinor,
    totalMinor,
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req);
  const summary = await calculateCartSummary(cart, req.query.pincode);
  return sendSuccess(res, summary);
});

export const addOrUpdateCartItem = asyncHandler(async (req, res) => {
  const { productId, variantId, quantity, selectedColor } = req.body;
  const product = await Product.findById(productId);
  if (!product || product.status !== 'published') {
    throw new ApiError(404, 'Product not available', 'PRODUCT_UNAVAILABLE');
  }

  const minQty = fromScaledQty(product.minOrderScaled);
  const incQty = fromScaledQty(product.incrementScaled);
  if (!isValidIncrement(quantity, minQty, incQty)) {
    throw new ApiError(
      400,
      `Quantity must be at least ${minQty} and in increments of ${incQty} ${product.sellingUnit}`,
      'INVALID_QUANTITY_INCREMENT'
    );
  }

  const qtyScaled = toScaledQty(quantity);
  let availableScaled = product.stockScaled - product.reservedScaled;

  if (variantId) {
    const variant = await ProductVariant.findOne({ _id: variantId, product: productId, isActive: true });
    if (!variant) throw new ApiError(404, 'Product variant not found', 'VARIANT_NOT_FOUND');
    availableScaled = variant.stockScaled - variant.reservedScaled;
  }

  if (qtyScaled > availableScaled) {
    throw new ApiError(409, 'Requested quantity exceeds available stock', 'INSUFFICIENT_STOCK');
  }

  const cart = await getOrCreateCart(req);
  const existingIdx = cart.items.findIndex(
    (i) =>
      i.product.toString() === productId &&
      (i.variant ? i.variant.toString() : null) === (variantId || null) &&
      i.selectedColor === (selectedColor || '')
  );

  if (existingIdx > -1) {
    cart.items[existingIdx].quantityScaled = qtyScaled;
  } else {
    cart.items.push({
      product: productId,
      variant: variantId || null,
      quantityScaled: qtyScaled,
      selectedColor: selectedColor || '',
    });
  }

  await cart.save();
  const summary = await calculateCartSummary(cart);
  return sendSuccess(res, summary, 'Cart updated');
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req);
  cart.items = cart.items.filter((i) => i._id.toString() !== req.params.itemId);
  await cart.save();
  const summary = await calculateCartSummary(cart);
  return sendSuccess(res, summary, 'Item removed from cart');
});

export const applyCouponToCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req);
  const code = (req.body.code || '').toUpperCase().trim();
  if (!code) {
    cart.couponCode = '';
    await cart.save();
    return sendSuccess(res, await calculateCartSummary(cart), 'Coupon removed');
  }

  const now = new Date();
  const coupon = await Coupon.findOne({
    code,
    isActive: true,
    validFrom: { $lte: now },
    validUntil: { $gte: now },
  });
  if (!coupon) throw new ApiError(400, 'Invalid or expired coupon code', 'INVALID_COUPON');
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'Coupon usage limit reached', 'COUPON_EXHAUSTED');
  }

  cart.couponCode = coupon.code;
  await cart.save();
  return sendSuccess(res, await calculateCartSummary(cart), 'Coupon applied');
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
  const guestId = req.body.guestId || req.headers['x-guest-id'];
  if (!guestId) return sendSuccess(res, await calculateCartSummary(await getOrCreateCart(req)));

  const guestCart = await Cart.findOne({ guestId });
  const userCart = await getOrCreateCart(req);

  if (guestCart && guestCart.items.length > 0) {
    for (const gItem of guestCart.items) {
      const match = userCart.items.find(
        (uItem) =>
          uItem.product.toString() === gItem.product.toString() &&
          (uItem.variant ? uItem.variant.toString() : null) ===
            (gItem.variant ? gItem.variant.toString() : null)
      );
      if (match) {
        match.quantityScaled = Math.max(match.quantityScaled, gItem.quantityScaled);
      } else {
        userCart.items.push(gItem);
      }
    }
    await userCart.save();
    await Cart.deleteOne({ _id: guestCart._id });
  }

  return sendSuccess(res, await calculateCartSummary(userCart), 'Guest cart merged');
});
