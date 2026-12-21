import crypto from 'crypto';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { ProductVariant } from '../models/ProductVariant.js';
import { Cart } from '../models/Cart.js';
import { Coupon } from '../models/Coupon.js';
import { CouponRedemption } from '../models/CouponRedemption.js';
import { Settings } from '../models/Settings.js';
import { ShippingZone } from '../models/ShippingZone.js';
import { Payment } from '../models/Payment.js';
import { WhatsappEnquiry } from '../models/WhatsappEnquiry.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import {
  toScaledQty,
  fromScaledQty,
  toMinorUnits,
  fromMinorUnits,
  isValidIncrement,
  calculateLineTotalMinor,
} from '../utils/precision.js';
import {
  runWithOptionalTransaction,
  reserveStockForItems,
  commitOrderStockDeduction,
  restoreOrderStock,
} from '../services/inventoryService.js';
import { createRazorpayGatewayOrder } from '../services/paymentService.js';
import { recordAuditLog } from '../services/auditService.js';
import { sendEmail } from '../services/emailService.js';
import { syncCharityTotals } from '../services/charityService.js';

const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'packed', 'cancelled'],
  processing: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'return_requested'],
  delivered: ['return_requested'],
  return_requested: ['returned'],
  cancelled: [],
  returned: [],
};

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `ME-${datePart}-${randPart}`;
}

export const createOrder = asyncHandler(async (req, res) => {
  const b = req.body;
  const guestId = req.headers['x-guest-id'] || '';

  const settings = (await Settings.findOne({ key: 'default' })) || {
    flatShippingMinor: 15000,
    freeShippingAboveMinor: 250000,
    taxRatePercent: 0,
    paymentMethods: { cod: true, razorpay: false },
  };

  if (b.paymentMethod === 'cod' && settings.paymentMethods && !settings.paymentMethods.cod) {
    throw new ApiError(400, 'Cash on Delivery is currently disabled', 'PAYMENT_METHOD_DISABLED');
  }
  if (b.paymentMethod === 'razorpay' && settings.paymentMethods && !settings.paymentMethods.razorpay) {
    throw new ApiError(400, 'Online Razorpay payment is currently disabled', 'PAYMENT_METHOD_DISABLED');
  }

  let requestedItems = b.items || [];
  let sourceCart = null;
  if (requestedItems.length === 0) {
    sourceCart = req.user
      ? await Cart.findOne({ user: req.user._id })
      : guestId
        ? await Cart.findOne({ guestId })
        : null;
    if (!sourceCart || sourceCart.items.length === 0) {
      throw new ApiError(400, 'Your shopping bag is empty', 'EMPTY_CART');
    }
    requestedItems = sourceCart.items.map((i) => ({
      productId: i.product.toString(),
      variantId: i.variant ? i.variant.toString() : null,
      quantity: fromScaledQty(i.quantityScaled),
    }));
  }

  const result = await runWithOptionalTransaction(async (session) => {
    let subtotalMinor = 0;
    const orderItems = [];
    const reservationItems = [];

    for (const reqItem of requestedItems) {
      const product = await Product.findById(reqItem.productId).session(session);
      if (!product || product.status !== 'published') {
        throw new ApiError(404, 'One or more products are unavailable', 'PRODUCT_UNAVAILABLE');
      }

      const minQty = fromScaledQty(product.minOrderScaled);
      const incQty = fromScaledQty(product.incrementScaled);
      if (!isValidIncrement(reqItem.quantity, minQty, incQty)) {
        throw new ApiError(
          400,
          `${product.name}: minimum ${minQty} in steps of ${incQty} ${product.sellingUnit}`,
          'INVALID_QUANTITY_INCREMENT'
        );
      }

      let unitPriceMinor =
        product.salePriceMinor !== null && product.salePriceMinor !== undefined
          ? product.salePriceMinor
          : product.regularPriceMinor;
      let sku = product.sku;
      let variantLabel = reqItem.selectedColor || product.color || '';
      let imageUrl = product.images?.[0]?.url || '';

      if (reqItem.selectedColor && Array.isArray(product.colorVariants)) {
        const matchedColor = product.colorVariants.find(
          (cv) => (cv.name || '').trim().toLowerCase() === String(reqItem.selectedColor).trim().toLowerCase()
        );
        if (matchedColor) {
          if (matchedColor.priceMinor !== null && matchedColor.priceMinor !== undefined) {
            unitPriceMinor = matchedColor.priceMinor;
          }
          if (matchedColor.sku) {
            sku = matchedColor.sku;
          }
          if (matchedColor.images?.[0]?.url) {
            imageUrl = matchedColor.images[0].url;
          }
        }
      }

      if (reqItem.variantId) {
        const variant = await ProductVariant.findOne({
          _id: reqItem.variantId,
          product: product._id,
          isActive: true,
        }).session(session);
        if (!variant) {
          throw new ApiError(404, `Selected variant for ${product.name} not found`, 'VARIANT_NOT_FOUND');
        }
        unitPriceMinor = variant.priceMinor;
        sku = variant.sku;
        variantLabel = [
          variant.attributes.color,
          variant.attributes.material,
          variant.attributes.packSize,
        ]
          .filter(Boolean)
          .join(' / ');
        if (variant.image?.url) imageUrl = variant.image.url;
      }

      const qtyScaled = toScaledQty(reqItem.quantity);
      const lineTotalMinor = calculateLineTotalMinor(unitPriceMinor, reqItem.quantity);
      subtotalMinor += lineTotalMinor;

      orderItems.push({
        product: product._id,
        variant: reqItem.variantId || null,
        productName: product.name,
        productSlug: product.slug,
        sku,
        imageUrl,
        variantLabel,
        sellingUnit: product.sellingUnit,
        quantityScaled: qtyScaled,
        unitPriceMinor,
        lineTotalMinor,
      });

      reservationItems.push({
        product: product._id,
        variant: reqItem.variantId || null,
        qtyScaled,
      });
    }

    // Coupon validation + atomic usage increment
    let discountMinor = 0;
    let appliedCoupon = null;
    const couponCode = (b.couponCode || sourceCart?.couponCode || '').toUpperCase().trim();

    if (couponCode) {
      const now = new Date();
      const couponQuery = {
        code: couponCode,
        isActive: true,
        validFrom: { $lte: now },
        validUntil: { $gte: now },
        $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
      };

      const coupon = await Coupon.findOneAndUpdate(
        couponQuery,
        { $inc: { usedCount: 1 } },
        { new: true, session }
      );

      if (!coupon) {
        throw new ApiError(400, 'Coupon is invalid, expired, or usage limit reached', 'INVALID_COUPON');
      }

      if (subtotalMinor < coupon.minOrderMinor) {
        throw new ApiError(
          400,
          `Minimum order of ${fromMinorUnits(coupon.minOrderMinor)} required for coupon ${coupon.code}`,
          'COUPON_MIN_ORDER'
        );
      }

      const perUserCount = await CouponRedemption.countDocuments({
        coupon: coupon._id,
        customerEmail: b.customerEmail.toLowerCase().trim(),
      }).session(session);

      if (perUserCount >= coupon.perCustomerLimit) {
        throw new ApiError(400, 'You have already reached the usage limit for this coupon', 'COUPON_USER_LIMIT');
      }

      if (coupon.type === 'percentage') {
        discountMinor = Math.round((subtotalMinor * coupon.value) / 100);
        if (coupon.maxDiscountMinor !== null) {
          discountMinor = Math.min(discountMinor, coupon.maxDiscountMinor);
        }
      } else {
        discountMinor = Math.min(subtotalMinor, coupon.value * 100);
      }
      appliedCoupon = coupon;
    }

    const afterDiscountMinor = Math.max(0, subtotalMinor - discountMinor);

    // Shipping zone check
    let shippingMinor = settings.flatShippingMinor || 0;
    let freeThreshold = settings.freeShippingAboveMinor;
    const zone = await ShippingZone.findOne({
      isActive: true,
      $or: [
        { pincodes: b.shippingAddress.pincode },
        { states: new RegExp(`^${b.shippingAddress.state}$`, 'i') },
      ],
    }).session(session);

    if (zone) {
      shippingMinor = zone.flatRateMinor;
      freeThreshold = zone.freeAboveMinor;
    }
    if (freeThreshold !== null && freeThreshold !== undefined && afterDiscountMinor >= freeThreshold) {
      shippingMinor = 0;
    }

    const taxMinor = 0;
    const totalMinor = afterDiscountMinor + shippingMinor;

    const initialStatus = b.paymentMethod === 'cod' ? 'confirmed' : 'pending';
    const orderNumber = generateOrderNumber();

    const [order] = await Order.create(
      [
        {
          orderNumber,
          user: req.user?._id || null,
          customerName: b.customerName,
          customerEmail: b.customerEmail.toLowerCase().trim(),
          customerPhone: b.customerPhone,
          shippingAddress: b.shippingAddress,
          billingAddress: b.billingAddress || b.shippingAddress,
          items: orderItems,
          shippingMethod: b.shippingMethod,
          paymentMethod: b.paymentMethod,
          paymentStatus: 'pending',
          orderStatus: initialStatus,
          statusHistory: [
            {
              status: initialStatus,
              note:
                b.paymentMethod === 'cod'
                  ? 'Order confirmed with Cash on Delivery'
                  : 'Order created awaiting payment',
              updatedBy: req.user?._id || null,
            },
          ],
          subtotalMinor,
          discountMinor,
          shippingMinor,
          taxMinor,
          totalMinor,
          couponCode: appliedCoupon?.code || '',
          charityCounted: b.paymentMethod === 'cod',
          notes: b.notes || '',
        },
      ],
      { session }
    );

    if (appliedCoupon) {
      await CouponRedemption.create(
        [
          {
            coupon: appliedCoupon._id,
            user: req.user?._id || null,
            customerEmail: b.customerEmail.toLowerCase().trim(),
            order: order._id,
            discountMinor,
          },
        ],
        { session }
      );
    }

    // Reserve stock atomically; for COD, immediately commit deduction
    await reserveStockForItems({
      items: reservationItems,
      userId: req.user?._id || null,
      sessionId: guestId,
      orderId: order._id,
      session,
    });

    if (b.paymentMethod === 'cod') {
      await commitOrderStockDeduction(order, req.user?._id || null, session);
      await syncCharityTotals(session);
    }

    let gatewayOrder = null;
    if (b.paymentMethod === 'razorpay') {
      gatewayOrder = await createRazorpayGatewayOrder({
        amountMinor: totalMinor,
        currency: 'INR',
        receipt: order.orderNumber,
      });
      order.razorpayOrderId = gatewayOrder.id;
      await order.save({ session });

      await Payment.create(
        [
          {
            order: order._id,
            provider: 'razorpay',
            razorpayOrderId: gatewayOrder.id,
            amountMinor: totalMinor,
            status: 'created',
          },
        ],
        { session }
      );
    } else {
      await Payment.create(
        [
          {
            order: order._id,
            provider: b.paymentMethod,
            amountMinor: totalMinor,
            status: 'created',
          },
        ],
        { session }
      );
    }

    if (sourceCart) {
      sourceCart.items = [];
      sourceCart.couponCode = '';
      await sourceCart.save({ session });
    }

    return { order, gatewayOrder };
  });

  await sendEmail({
    to: result.order.customerEmail,
    subject: `Order ${result.order.orderNumber} — Maison Étoffe`,
    text: `Thank you for your order ${result.order.orderNumber}. Total: ₹${fromMinorUnits(
      result.order.totalMinor
    )}`,
  });

  return sendSuccess(
    res,
    {
      order: {
        ...result.order.toObject(),
        subtotal: fromMinorUnits(result.order.subtotalMinor),
        discount: fromMinorUnits(result.order.discountMinor),
        shipping: fromMinorUnits(result.order.shippingMinor),
        tax: fromMinorUnits(result.order.taxMinor),
        total: fromMinorUnits(result.order.totalMinor),
      },
      gatewayOrder: result.gatewayOrder,
    },
    'Order created successfully',
    201
  );
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  return sendSuccess(res, {
    orders: orders.map((o) => {
      const obj = o.toObject();
      return {
        ...obj,
        subtotal: fromMinorUnits(obj.subtotalMinor),
        discount: fromMinorUnits(obj.discountMinor),
        shipping: fromMinorUnits(obj.shippingMinor),
        total: fromMinorUnits(obj.totalMinor),
        items: (obj.items || []).map((it) => ({
          ...it,
          quantity: fromScaledQty(it.quantityScaled),
          unitPrice: fromMinorUnits(it.unitPriceMinor),
          lineTotal: fromMinorUnits(it.lineTotalMinor),
        })),
      };
    }),
  });
});

export const getOrderByNumber = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber });
  if (!order) throw new ApiError(404, 'Order not found', 'ORDER_NOT_FOUND');

  const isAdmin = ['staff', 'super_admin'].includes(req.user?.role);
  if (!isAdmin && (!req.user || order.user?.toString() !== req.user._id.toString())) {
    throw new ApiError(403, 'Not authorized to view this order', 'FORBIDDEN');
  }

  return sendSuccess(res, {
    order: {
      ...order.toObject(),
      subtotal: fromMinorUnits(order.subtotalMinor),
      discount: fromMinorUnits(order.discountMinor),
      shipping: fromMinorUnits(order.shippingMinor),
      tax: fromMinorUnits(order.taxMinor),
      total: fromMinorUnits(order.totalMinor),
    },
  });
});

export const listAdminOrders = asyncHandler(async (req, res) => {
  const { status, paymentStatus, q, page = 1, limit = 30 } = req.query;
  const filter = {};
  if (status) filter.orderStatus = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ orderNumber: regex }, { customerName: regex }, { customerEmail: regex }];
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Number(limit));

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    orders: orders.map((o) => {
      const obj = o.toObject();
      return {
        ...obj,
        total: fromMinorUnits(obj.totalMinor),
        subtotal: fromMinorUnits(obj.subtotalMinor),
        discount: fromMinorUnits(obj.discountMinor || 0),
        shipping: fromMinorUnits(obj.shippingMinor || 0),
        items: (obj.items || []).map((it) => ({
          ...it,
          quantity: fromScaledQty(it.quantityScaled),
          unitPrice: fromMinorUnits(it.unitPriceMinor),
          lineTotal: fromMinorUnits(it.lineTotalMinor),
          unit: it.sellingUnit || 'piece',
        })),
      };
    }),
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  });
});

export const updateAdminOrderItems = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const incomingItems = Array.isArray(req.body?.items) ? req.body.items : [];
  if (incomingItems.length === 0) {
    throw new ApiError(
      400,
      'Order must contain at least one item. Set status to Cancelled if all items are unavailable.',
      'VALIDATION_ERROR'
    );
  }

  const order = await Order.findById(id);
  if (!order) throw new ApiError(404, 'Order not found', 'NOT_FOUND');

  let subtotalMinor = 0;
  const nextItems = incomingItems.map((it) => {
    const qty = Number(it.quantity);
    const unitPrice = Number(it.unitPrice);
    if (!it.productName?.trim() || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new ApiError(400, 'Each order item needs a valid name, quantity (> 0), and price.', 'VALIDATION_ERROR');
    }
    const unitPriceMinor = toMinorUnits(unitPrice);
    const lineTotalMinor = calculateLineTotalMinor(unitPriceMinor, qty);
    subtotalMinor += lineTotalMinor;
    return {
      product: it.productId || it.product || undefined,
      variant: it.variant || null,
      productName: it.productName.trim(),
      productSlug: it.productSlug || '',
      sku: (it.sku || '').trim().toUpperCase(),
      imageUrl: it.imageUrl || '',
      variantLabel: (it.variantLabel || it.colorName || '').trim(),
      sellingUnit: it.sellingUnit || it.unit || 'meter',
      quantityScaled: toScaledQty(qty),
      unitPriceMinor,
      lineTotalMinor,
    };
  });

  order.items = nextItems;
  order.subtotalMinor = subtotalMinor;
  order.totalMinor = Math.max(
    0,
    subtotalMinor - (order.discountMinor || 0) + (order.shippingMinor || 0) + (order.taxMinor || 0)
  );
  await order.save();

  await recordAuditLog({
    req,
    action: 'UPDATE_ORDER_ITEMS',
    resourceType: 'Order',
    resourceId: order._id,
    summary: `Updated items for order ${order.orderNumber} (${nextItems.length} items)`,
  });

  const obj = order.toObject();
  return sendSuccess(
    res,
    {
      order: {
        ...obj,
        total: fromMinorUnits(obj.totalMinor),
        items: (obj.items || []).map((it) => ({
          ...it,
          quantity: fromScaledQty(it.quantityScaled),
          unitPrice: fromMinorUnits(it.unitPriceMinor),
          lineTotal: fromMinorUnits(it.lineTotalMinor),
          unit: it.sellingUnit || 'piece',
        })),
      },
    },
    'Order items updated'
  );
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note = '', trackingNumber, courierPartner, trackingUrl } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found', 'ORDER_NOT_FOUND');

  const allowed = ALLOWED_TRANSITIONS[order.orderStatus] || [];
  if (!allowed.includes(status)) {
    throw new ApiError(
      400,
      `Cannot transition order from ${order.orderStatus} to ${status}`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  await runWithOptionalTransaction(async (session) => {
    order.orderStatus = status;
    order.statusHistory.push({
      status,
      note,
      updatedBy: req.user._id,
    });

    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
    if (courierPartner !== undefined) order.courierPartner = courierPartner;
    if (trackingUrl !== undefined) order.trackingUrl = trackingUrl;

    if (status === 'confirmed' && !order.stockDeducted) {
      await commitOrderStockDeduction(order, req.user._id, session);
    }

    if (status === 'confirmed' && !order.charityCounted) {
      order.charityCounted = true;
    }

    if (status === 'cancelled' || status === 'returned') {
      order.charityCounted = false;
    }

    if (status === 'cancelled' && !order.stockRestored) {
      await restoreOrderStock(order, req.user._id, 'restock', session);
    }

    await order.save({ session });
    await syncCharityTotals(session);
  });

  await recordAuditLog({
    req,
    action: 'UPDATE_ORDER_STATUS',
    resourceType: 'Order',
    resourceId: order._id,
    summary: `Order ${order.orderNumber} transitioned to ${status}`,
  });

  return sendSuccess(res, { order }, 'Order status updated');
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.user?.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to cancel this order', 'FORBIDDEN');
  }
  if (!['pending', 'confirmed'].includes(order.orderStatus)) {
    throw new ApiError(400, 'Order can no longer be cancelled directly', 'CANNOT_CANCEL');
  }

  await runWithOptionalTransaction(async (session) => {
    order.orderStatus = 'cancelled';
    order.charityCounted = false;
    order.statusHistory.push({
      status: 'cancelled',
      note: req.body.reason || 'Cancelled by customer',
      updatedBy: req.user._id,
    });
    await restoreOrderStock(order, req.user._id, 'restock', session);
    await order.save({ session });
    await syncCharityTotals(session);
  });

  return sendSuccess(res, { order }, 'Order cancelled and stock restored');
});

export const restockReturnedOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.orderStatus !== 'returned') {
    throw new ApiError(400, 'Order must be in returned status before restocking', 'INVALID_STATUS');
  }

  await runWithOptionalTransaction(async (session) => {
    await restoreOrderStock(order, req.user._id, 'return_restock', session);
  });

  await recordAuditLog({
    req,
    action: 'RESTOCK_RETURNED_ORDER',
    resourceType: 'Order',
    resourceId: order._id,
    summary: `Inspected and restocked items from ${order.orderNumber}`,
  });

  return sendSuccess(res, { order }, 'Returned inventory restocked');
});

export const clearAllAdminOrders = asyncHandler(async (req, res) => {
  const [orderResult, enquiryResult] = await Promise.all([
    Order.deleteMany({}),
    WhatsappEnquiry.deleteMany({}),
  ]);
  await syncCharityTotals();

  await recordAuditLog({
    req,
    action: 'CLEAR_ALL_ORDERS',
    resourceType: 'Order',
    summary: `Cleared ${orderResult.deletedCount || 0} orders and ${enquiryResult.deletedCount || 0} WhatsApp enquiries`,
  });

  return sendSuccess(
    res,
    {
      deletedOrders: orderResult.deletedCount || 0,
      deletedEnquiries: enquiryResult.deletedCount || 0,
    },
    'All orders cleared'
  );
});

export const deleteAdminOrder = asyncHandler(async (req, res) => {
  const order = await Order.findByIdAndDelete(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found', 'NOT_FOUND');

  await syncCharityTotals();

  await recordAuditLog({
    req,
    action: 'DELETE_ORDER',
    resourceType: 'Order',
    resourceId: order._id,
    summary: `Deleted order ${order.orderNumber}`,
  });

  return sendSuccess(res, { id: order._id }, 'Order deleted');
});
