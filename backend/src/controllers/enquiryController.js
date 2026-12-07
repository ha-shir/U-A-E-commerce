import { WhatsappEnquiry } from '../models/WhatsappEnquiry.js';
import { Settings } from '../models/Settings.js';
import { sendSuccess, ApiError } from '../utils/apiResponse.js';

export async function createWhatsappEnquiry(req, res, next) {
  try {
    const {
      customerName,
      customerEmail = '',
      customerPhone = '',
      location = '',
      items = [],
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
      items: Array.isArray(items)
        ? items.map((it) => ({
            productId: String(it.productId || ''),
            productName: String(it.productName || 'Product').trim(),
            quantity: Number(it.quantity) || 1,
            unit: String(it.unit || 'meter'),
            colorName: String(it.colorName || 'Standard'),
            lineTotal: Number(it.lineTotal) || 0,
          }))
        : [],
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
    return sendSuccess(res, { enquiries });
  } catch (err) {
    return next(err);
  }
}

export async function updateWhatsappEnquiryStatus(req, res, next) {
  try {
    const allowed = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    const { status } = req.body || {};
    if (!allowed.includes(status)) {
      throw new ApiError(400, 'Invalid booking status', 'VALIDATION_ERROR');
    }
    const existing = await WhatsappEnquiry.findById(req.params.id);
    if (!existing) {
      throw new ApiError(404, 'Enquiry not found', 'NOT_FOUND');
    }
    const shouldAddCharity = status === 'confirmed' && !existing.charityCounted;
    existing.status = status;
    existing.isRead = true;
    if (shouldAddCharity) {
      existing.charityCounted = true;
    }
    await existing.save();

    if (shouldAddCharity) {
      await Settings.findOneAndUpdate(
        { key: 'default' },
        { $inc: { charityTotal: 10 } },
        { upsert: true }
      );
    }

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
