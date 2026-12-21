import mongoose from 'mongoose';
import { WhatsappEnquiry } from '../models/WhatsappEnquiry.js';
import { Product } from '../models/Product.js';
import { sendSuccess, ApiError } from '../utils/apiResponse.js';
import { syncCharityTotals } from '../services/charityService.js';

export async function createWhatsappEnquiry(req, res, next) {
  try {
    const {
      customerName,
      customerEmail = '',
      customerPhone = '',
      location = '',
      shippingAddress = '',
      items = [],
      couponCode = '',
      discountAmount = 0,
      shippingAmount = 0,
      totalAmount = 0,
      source = 'checkout',
    } = req.body || {};

    if (!customerName || String(customerName).trim().length < 2) {
      throw new ApiError(400, 'Customer name is required', 'VALIDATION_ERROR');
    }

    const enquiry = await WhatsappEnquiry.create({
      userId: req.user?._id || null,
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail).trim(),
      customerPhone: String(customerPhone).trim(),
      location: String(location).trim(),
      shippingAddress: String(shippingAddress).trim(),
      items: Array.isArray(items)
        ? items.map((it) => ({
            productId: String(it.productId || ''),
            productName: String(it.productName || 'Product').trim(),
            productSlug: String(it.productSlug || ''),
            sku: String(it.sku || ''),
            imageUrl: String(it.imageUrl || ''),
            quantity: Number(it.quantity) || 1,
            unit: String(it.unit || 'meter'),
            colorName: String(it.colorName || 'Standard'),
            colorHex: String(it.colorHex || ''),
            unitPrice: Number(it.unitPrice) || 0,
            lineTotal: Number(it.lineTotal) || 0,
          }))
        : [],
      couponCode: String(couponCode || '').trim(),
      discountAmount: Number(discountAmount) || 0,
      shippingAmount: Number(shippingAmount) || 0,
      totalAmount: Number(totalAmount) || 0,
      source: source === 'product_enquiry' ? 'product_enquiry' : 'checkout',
      isRead: false,
    });

    return sendSuccess(res, { enquiry }, 'WhatsApp enquiry logged', 201);
  } catch (err) {
    return next(err);
  }
}

export async function listWhatsappEnquiries(_req, res, next) {
  try {
    const [enquiries, unreadCount] = await Promise.all([
      WhatsappEnquiry.find({}).sort({ createdAt: -1 }).limit(30).lean(),
      WhatsappEnquiry.countDocuments({ isRead: false }),
    ]);
    return sendSuccess(res, { enquiries, unreadCount });
  } catch (err) {
    return next(err);
  }
}

export async function getMyWhatsappEnquiries(req, res, next) {
  try {
    const email = (req.user?.email || '').toLowerCase().trim();
    const filter = email
      ? { $or: [{ userId: req.user._id }, { customerEmail: email }] }
      : { userId: req.user._id };
    const enquiries = await WhatsappEnquiry.find(filter).sort({ createdAt: -1 }).limit(30).lean();

    const productIds = new Set();
    enquiries.forEach((enq) => {
      (enq.items || []).forEach((it) => {
        if (it.productId && mongoose.Types.ObjectId.isValid(it.productId)) {
          productIds.add(it.productId);
        }
      });
    });

    const productMap = new Map();
    if (productIds.size > 0) {
      const products = await Product.find({ _id: { $in: Array.from(productIds) } })
        .select('slug sku images colorVariants')
        .lean();
      products.forEach((p) => productMap.set(String(p._id), p));
    }

    const hydrated = enquiries.map((enq) => ({
      ...enq,
      items: (enq.items || []).map((it) => {
        const prod = productMap.get(String(it.productId || ''));
        const matchedColor =
          prod && it.colorName
            ? (prod.colorVariants || []).find(
                (cv) => (cv.name || '').toLowerCase() === it.colorName.toLowerCase()
              )
            : null;
        return {
          ...it,
          productSlug: it.productSlug || prod?.slug || '',
          sku: it.sku || prod?.sku || '',
          colorHex: it.colorHex || matchedColor?.hex || '',
          imageUrl:
            it.imageUrl ||
            matchedColor?.images?.[0]?.url ||
            prod?.images?.[0]?.url ||
            '',
        };
      }),
    }));

    return sendSuccess(res, { enquiries: hydrated });
  } catch (err) {
    return next(err);
  }
}

export async function updateWhatsappEnquiryStatus(req, res, next) {
  try {
    const allowed = [
      'pending',
      'confirmed',
      'processing',
      'packed',
      'shipped',
      'delivered',
      'cancelled',
      'return_requested',
      'returned',
    ];
    const { status } = req.body || {};
    if (!allowed.includes(status)) {
      throw new ApiError(400, 'Invalid booking status', 'VALIDATION_ERROR');
    }
    const existing = await WhatsappEnquiry.findById(req.params.id);
    if (!existing) {
      throw new ApiError(404, 'Enquiry not found', 'NOT_FOUND');
    }
    existing.status = status;
    existing.isRead = true;
    existing.charityCounted = ['confirmed', 'processing', 'packed', 'shipped', 'delivered'].includes(status);
    await existing.save();

    await syncCharityTotals();

    return sendSuccess(res, { enquiry: existing.toObject() }, 'Status updated');
  } catch (err) {
    return next(err);
  }
}

export async function markWhatsappEnquiryRead(req, res, next) {
  try {
    const updated = await WhatsappEnquiry.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    ).lean();
    if (!updated) {
      throw new ApiError(404, 'Enquiry not found', 'NOT_FOUND');
    }
    return sendSuccess(res, { enquiry: updated }, 'Marked as read');
  } catch (err) {
    return next(err);
  }
}

export async function updateWhatsappEnquiryItems(req, res, next) {
  try {
    const incomingItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (incomingItems.length === 0) {
      throw new ApiError(
        400,
        'Order must contain at least one item. Set status to Cancelled if all items are unavailable.',
        'VALIDATION_ERROR'
      );
    }

    const enquiry = await WhatsappEnquiry.findById(req.params.id);
    if (!enquiry) {
      throw new ApiError(404, 'Enquiry not found', 'NOT_FOUND');
    }

    let totalAmount = 0;
    const nextItems = incomingItems.map((it) => {
      const qty = Number(it.quantity);
      const unitPrice = Number(it.unitPrice);
      if (
        !it.productName?.trim() ||
        !Number.isFinite(qty) ||
        qty <= 0 ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
        throw new ApiError(400, 'Each order item needs a valid name, quantity (> 0), and price.', 'VALIDATION_ERROR');
      }
      const lineTotal = Number((qty * unitPrice).toFixed(2));
      totalAmount += lineTotal;
      return {
        productId: it.productId || undefined,
        productSlug: it.productSlug || '',
        productName: it.productName.trim(),
        sku: (it.sku || '').trim().toUpperCase(),
        imageUrl: it.imageUrl || '',
        colorName: (it.colorName || it.variantLabel || 'Standard').trim(),
        colorHex: it.colorHex || '',
        quantity: qty,
        unit: it.unit || it.sellingUnit || 'meter',
        unitPrice,
        lineTotal,
      };
    });

    enquiry.items = nextItems;
    enquiry.totalAmount = Number(totalAmount.toFixed(2));
    enquiry.isRead = true;
    await enquiry.save();

    return sendSuccess(res, { enquiry: enquiry.toObject() }, 'Order items updated');
  } catch (err) {
    return next(err);
  }
}

export async function deleteWhatsappEnquiry(req, res, next) {
  try {
    const deleted = await WhatsappEnquiry.findByIdAndDelete(req.params.id);
    if (!deleted) {
      throw new ApiError(404, 'Enquiry not found', 'NOT_FOUND');
    }
    await syncCharityTotals();
    return sendSuccess(res, { id: deleted._id }, 'Order deleted');
  } catch (err) {
    return next(err);
  }
}
