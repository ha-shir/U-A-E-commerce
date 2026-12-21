import bcrypt from 'bcryptjs';
import { Banner } from '../models/Banner.js';
import { Collection } from '../models/Collection.js';
import { HomepageSection } from '../models/HomepageSection.js';
import { Settings } from '../models/Settings.js';
import { ShippingZone } from '../models/ShippingZone.js';
import { Review } from '../models/Review.js';
import { Testimonial } from '../models/Testimonial.js';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { WhatsappEnquiry } from '../models/WhatsappEnquiry.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { recordAuditLog } from '../services/auditService.js';
import { fromMinorUnits } from '../utils/precision.js';
import {
  getCharityStats as fetchCharityStats,
  clearCharityFund as clearCharityFundService,
  updateLastCharityCollected as updateLastCharityCollectedService,
} from '../services/charityService.js';

const DEFAULT_HERO_BANNERS = [
  {
    title: 'Banner 01 — Signature Collection',
    eyebrow: 'AUTUMN / SIGNATURE COLLECTION',
    heading: 'THE ART OF BEAUTIFUL MATERIALS',
    highlightedHeading: '',
    subheading: 'Every Detail. Every Creation.',
    description:
      'Discover premium fabrics, intricate laces and carefully curated accessories for your next creation.',
    ctaLabel: 'Explore Collections',
    ctaLink: '/collections/fabrics',
    secondaryCtaLabel: '',
    secondaryCtaLink: '',
    desktopImage: { url: '/images/hero-silk.jpg', publicId: '' },
    mobileImage: { url: '/images/hero-silk.jpg', publicId: '' },
    overlayOpacity: 85,
    contentAlignment: 'left',
    displayOrder: 0,
    isActive: true,
  },
  {
    title: 'Banner 02 — Artisanal Lacework',
    eyebrow: 'ARTISANAL LACEWORK',
    heading: 'DELICATE THREADS, TIMELESS FORM',
    highlightedHeading: '',
    subheading: 'Crafted for Bespoke Silhouettes.',
    description:
      'French Chantilly, botanical embroidery and scalloped borders selected for couture and bridal studios.',
    ctaLabel: 'Discover Laces',
    ctaLink: '/collections/lace',
    secondaryCtaLabel: '',
    secondaryCtaLink: '',
    desktopImage: { url: '/images/hero-lace.jpg', publicId: '' },
    mobileImage: { url: '/images/hero-lace.jpg', publicId: '' },
    overlayOpacity: 85,
    contentAlignment: 'left',
    displayOrder: 1,
    isActive: true,
  },
  {
    title: 'Banner 03 — Your Order, Their Smile',
    eyebrow: 'CHARITY INITIATIVE',
    heading: 'YOUR ORDER, THEIR SMILE ❤️',
    highlightedHeading: '',
    subheading: '₹10 from Every Order',
    description:
      "A small contribution from us, made in your name, to make someone's life a little better.",
    ctaLabel: 'Read Charity Story',
    ctaLink: '/charity',
    secondaryCtaLabel: '',
    secondaryCtaLink: '',
    desktopImage: { url: '/images/hero-atelier.jpg', publicId: '' },
    mobileImage: { url: '/images/hero-atelier.jpg', publicId: '' },
    overlayOpacity: 85,
    contentAlignment: 'left',
    displayOrder: 2,
    isActive: true,
  },
];

async function ensureDefaultBannersSeeded() {
  const count = await Banner.countDocuments();
  if (count === 0) {
    await Banner.insertMany(DEFAULT_HERO_BANNERS);
  }
}

function sanitizeBannerPayload(raw = {}, { partial = false } = {}) {
  const payload = {};
  const strFields = [
    'title',
    'eyebrow',
    'heading',
    'highlightedHeading',
    'subheading',
    'description',
    'ctaLabel',
    'ctaLink',
    'secondaryCtaLabel',
    'secondaryCtaLink',
    'desktopPosition',
    'mobilePosition',
  ];
  for (const key of strFields) {
    if (raw[key] !== undefined) {
      payload[key] = String(raw[key] || '').trim();
    }
  }

  if (!partial && (!payload.title || payload.title.length < 2)) {
    throw new ApiError(400, 'Banner Name is required (at least 2 characters)', 'VALIDATION_ERROR');
  }
  if (!partial && (!payload.heading || payload.heading.length < 2)) {
    throw new ApiError(400, 'Main Heading is required (at least 2 characters)', 'VALIDATION_ERROR');
  }

  if (raw.desktopImage !== undefined) {
    const url = String(raw.desktopImage?.url || '').trim();
    if (!url || url.startsWith('blob:')) {
      throw new ApiError(400, 'A valid Desktop Banner Image URL is required', 'VALIDATION_ERROR');
    }
    payload.desktopImage = {
      url,
      publicId: String(raw.desktopImage?.publicId || '').trim(),
    };
  } else if (!partial) {
    throw new ApiError(400, 'Desktop Banner Image is required', 'VALIDATION_ERROR');
  }

  if (raw.mobileImage !== undefined) {
    const mUrl = String(raw.mobileImage?.url || '').trim();
    payload.mobileImage =
      mUrl && !mUrl.startsWith('blob:')
        ? { url: mUrl, publicId: String(raw.mobileImage?.publicId || '').trim() }
        : null;
  }

  if (raw.overlayOpacity !== undefined) {
    const num = Number(raw.overlayOpacity);
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      throw new ApiError(400, 'Image Overlay Opacity must be between 0 and 100', 'VALIDATION_ERROR');
    }
    payload.overlayOpacity = Math.round(num);
  }

  if (raw.contentAlignment !== undefined) {
    const align = String(raw.contentAlignment).toLowerCase();
    if (!['left', 'center', 'right'].includes(align)) {
      throw new ApiError(400, 'Content Alignment must be left, center, or right', 'VALIDATION_ERROR');
    }
    payload.contentAlignment = align;
  }

  if (raw.displayOrder !== undefined) {
    payload.displayOrder = Number(raw.displayOrder) || 0;
  }

  if (raw.isActive !== undefined) {
    payload.isActive = Boolean(raw.isActive);
  }

  return payload;
}

// --- Banners ---
export const listBanners = asyncHandler(async (req, res) => {
  await ensureDefaultBannersSeeded();
  const isAdmin = ['staff', 'super_admin'].includes(req.user?.role);
  res.setHeader('Cache-Control', 'no-store');
  const banners = await Banner.find(isAdmin ? {} : { isActive: true }).sort({
    displayOrder: 1,
    createdAt: 1,
  });
  return sendSuccess(res, { banners });
});

export const createBanner = asyncHandler(async (req, res) => {
  const payload = sanitizeBannerPayload(req.body, { partial: false });
  if (req.body.displayOrder === undefined) {
    const maxDoc = await Banner.findOne().sort({ displayOrder: -1 }).select('displayOrder').lean();
    payload.displayOrder = maxDoc ? Number(maxDoc.displayOrder || 0) + 1 : 0;
  }
  const banner = await Banner.create(payload);
  await recordAuditLog({ req, action: 'CREATE_BANNER', resourceType: 'Banner', resourceId: banner._id });
  return sendSuccess(res, { banner }, 'Banner created', 201);
});

export const updateBanner = asyncHandler(async (req, res) => {
  const payload = sanitizeBannerPayload(req.body, { partial: true });
  const banner = await Banner.findByIdAndUpdate(req.params.id, payload, { new: true });
  if (!banner) throw new ApiError(404, 'Banner not found');
  await recordAuditLog({ req, action: 'UPDATE_BANNER', resourceType: 'Banner', resourceId: banner._id });
  return sendSuccess(res, { banner }, 'Banner updated');
});

export const reorderBanners = asyncHandler(async (req, res) => {
  const { orderedIds } = req.body || {};
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    throw new ApiError(400, 'orderedIds array is required', 'VALIDATION_ERROR');
  }
  const ops = orderedIds.map((id, idx) => ({
    updateOne: {
      filter: { _id: id },
      update: { $set: { displayOrder: idx } },
    },
  }));
  await Banner.bulkWrite(ops);
  const banners = await Banner.find().sort({ displayOrder: 1, createdAt: 1 });
  await recordAuditLog({ req, action: 'REORDER_BANNERS', resourceType: 'Banner', summary: `Reordered ${orderedIds.length} banners` });
  return sendSuccess(res, { banners }, 'Banner order updated');
});

export const deleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findByIdAndDelete(req.params.id);
  if (!banner) throw new ApiError(404, 'Banner not found');
  await recordAuditLog({ req, action: 'DELETE_BANNER', resourceType: 'Banner', resourceId: banner._id });
  return sendSuccess(res, null, 'Banner deleted');
});

// --- Collections ---
export const listCollections = asyncHandler(async (req, res) => {
  const isAdmin = ['staff', 'super_admin'].includes(req.user?.role);
  const collections = await Collection.find(isAdmin ? {} : { isActive: true })
    .populate('products', 'name slug images regularPriceMinor salePriceMinor sellingUnit')
    .sort({ displayOrder: 1 });
  return sendSuccess(res, { collections });
});

export const upsertCollection = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const col = id
    ? await Collection.findByIdAndUpdate(id, req.body, { new: true })
    : await Collection.create(req.body);
  if (!col) throw new ApiError(404, 'Collection not found');
  return sendSuccess(res, { collection: col }, id ? 'Collection updated' : 'Collection created', id ? 200 : 201);
});

export const deleteCollection = asyncHandler(async (req, res) => {
  await Collection.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Collection deleted');
});

// --- Homepage CMS ---
export const getHomepageContent = asyncHandler(async (req, res) => {
  await ensureDefaultBannersSeeded();
  const isAdmin = ['staff', 'super_admin'].includes(req.user?.role);
  const filter = isAdmin ? {} : { isVisible: true, isPublished: true };
  res.setHeader('Cache-Control', 'no-store');
  const [sections, banners, collections, testimonials] = await Promise.all([
    HomepageSection.find(filter).sort({ displayOrder: 1 }),
    Banner.find(isAdmin ? {} : { isActive: true }).sort({ displayOrder: 1, createdAt: 1 }),
    Collection.find(isAdmin ? {} : { isActive: true, isFeatured: true }).sort({ displayOrder: 1 }),
    Testimonial.find(isAdmin ? {} : { isActive: true }).sort({ displayOrder: 1, createdAt: -1 }),
  ]);
  return sendSuccess(res, { sections, banners, collections, testimonials });
});

export const updateHomepageSection = asyncHandler(async (req, res) => {
  const section = await HomepageSection.findOneAndUpdate(
    { key: req.params.key },
    req.body,
    { new: true, upsert: true }
  );
  await recordAuditLog({
    req,
    action: 'UPDATE_HOMEPAGE_SECTION',
    resourceType: 'HomepageSection',
    resourceId: section._id,
    summary: `Updated homepage section ${section.key}`,
  });
  return sendSuccess(res, { section }, 'Homepage section updated');
});

// --- Charity ---
export const getCharityStats = asyncHandler(async (_req, res) => {
  const stats = await fetchCharityStats();
  res.setHeader('Cache-Control', 'no-store');
  return sendSuccess(res, { stats });
});

export const clearCharityFund = asyncHandler(async (_req, res) => {
  const stats = await clearCharityFundService();
  res.setHeader('Cache-Control', 'no-store');
  return sendSuccess(res, { stats });
});

export const updateLastCharityCollected = asyncHandler(async (req, res) => {
  const parsed = Number(req.body?.amount);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Please enter a valid non-negative amount.');
  }
  const stats = await updateLastCharityCollectedService(parsed);
  res.setHeader('Cache-Control', 'no-store');
  return sendSuccess(res, { stats });
});

// --- Settings ---
export const getPublicSettings = asyncHandler(async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  let settings = await Settings.findOne({ key: 'default' });
  if (!settings) settings = await Settings.create({ key: 'default' });
  const charityStats = await fetchCharityStats();
  const obj = settings.toObject();
  return sendSuccess(res, {
    settings: {
      brandName: obj.brandName,
      brandTagline: obj.brandTagline,
      logo: obj.logo,
      favicon: obj.favicon,
      contactPhone: obj.contactPhone,
      whatsappNumber: obj.whatsappNumber,
      whatsappEnabled: obj.whatsappEnabled,
      whatsappOnlyMode: obj.whatsappOnlyMode,
      email: obj.email,
      address: obj.address,
      hours: obj.hours,
      socialLinks: obj.socialLinks,
      currencyCode: obj.currencyCode,
      currencySymbol: obj.currencySymbol,
      upiId: obj.upiId || '',
      upiQrImage: obj.upiQrImage || { url: '', publicId: '' },
      shippingEnabled: obj.shippingEnabled !== false,
      flatShipping: fromMinorUnits(obj.flatShippingMinor),
      freeShippingAbove: fromMinorUnits(obj.freeShippingAboveMinor),
      taxRatePercent: obj.taxRatePercent,
      paymentMethods: obj.paymentMethods,
      reviewsEnabled: obj.reviewsEnabled,
      charityTotal: charityStats.totalCharityAmount,
      charityOrdersCount: charityStats.totalOrders,
      lastCharityCollectedAmount: charityStats.lastCollectedAmount,
      lastCharityClearedAt: charityStats.lastClearedAt,
      privacyPolicy: obj.privacyPolicy,
      termsConditions: obj.termsConditions,
      shippingPolicy: obj.shippingPolicy,
      returnPolicy: obj.returnPolicy,
      seoTitle: obj.seoTitle,
      seoDescription: obj.seoDescription,
    },
  });
});

export const updateSettings = asyncHandler(async (req, res) => {
  let settings = await Settings.findOne({ key: 'default' });
  if (!settings) settings = await Settings.create({ key: 'default' });

  const payload = { ...req.body };
  if (payload.flatShipping !== undefined) {
    payload.flatShippingMinor = Math.max(0, Math.round(Number(payload.flatShipping) * 100));
    delete payload.flatShipping;
  }
  if (payload.freeShippingAbove !== undefined) {
    payload.freeShippingAboveMinor = Math.max(0, Math.round(Number(payload.freeShippingAbove) * 100));
    delete payload.freeShippingAbove;
  }
  Object.assign(settings, payload);
  await settings.save();

  await recordAuditLog({
    req,
    action: 'UPDATE_SETTINGS',
    resourceType: 'Settings',
    resourceId: settings._id,
    summary: 'Updated website settings',
  });

  return sendSuccess(res, { settings }, 'Settings updated');
});

// --- Shipping Zones ---
export const listShippingZones = asyncHandler(async (_req, res) => {
  const zones = await ShippingZone.find().sort({ createdAt: -1 });
  return sendSuccess(res, { zones });
});

export const upsertShippingZone = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const zone = id
    ? await ShippingZone.findByIdAndUpdate(id, req.body, { new: true })
    : await ShippingZone.create(req.body);
  if (!zone) throw new ApiError(404, 'Shipping zone not found');
  return sendSuccess(res, { zone }, 'Shipping zone saved', id ? 200 : 201);
});

export const deleteShippingZone = asyncHandler(async (req, res) => {
  await ShippingZone.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Shipping zone deleted');
});

// --- Reviews ---
export const listProductReviews = asyncHandler(async (req, res) => {
  const settings = await Settings.findOne({ key: 'default' });
  if (settings && !settings.reviewsEnabled) {
    return sendSuccess(res, { reviews: [], reviewsEnabled: false });
  }
  const reviews = await Review.find({
    product: req.params.productId,
    status: 'approved',
    isVisible: true,
  }).sort({ createdAt: -1 });
  return sendSuccess(res, { reviews, reviewsEnabled: true });
});

export const createReview = asyncHandler(async (req, res) => {
  const settings = await Settings.findOne({ key: 'default' });
  if (settings && !settings.reviewsEnabled) {
    throw new ApiError(403, 'Product reviews are currently disabled', 'REVIEWS_DISABLED');
  }

  const { productId, rating, title, comment } = req.body;
  const verified = await Order.exists({
    user: req.user._id,
    'items.product': productId,
    orderStatus: 'delivered',
  });

  const review = await Review.create({
    product: productId,
    user: req.user._id,
    authorName: req.user.name,
    rating,
    title,
    comment,
    isVerifiedPurchase: Boolean(verified),
    status: 'pending',
    isVisible: false,
  });

  return sendSuccess(res, { review }, 'Review submitted for moderation', 201);
});

export const listAdminReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find()
    .populate('product', 'name slug')
    .sort({ createdAt: -1 });
  return sendSuccess(res, { reviews });
});

export const moderateReview = asyncHandler(async (req, res) => {
  const { status, isVisible } = req.body;
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { status, isVisible: isVisible ?? status === 'approved' },
    { new: true }
  );
  if (!review) throw new ApiError(404, 'Review not found');

  const stats = await Review.aggregate([
    { $match: { product: review.product, status: 'approved', isVisible: true } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.findByIdAndUpdate(review.product, {
    ratingAvg: stats[0]?.avg ? Number(stats[0].avg.toFixed(2)) : 0,
    ratingCount: stats[0]?.count || 0,
  });

  return sendSuccess(res, { review }, 'Review moderated');
});

// --- Customers & Staff (Admin) ---
export const listCustomers = asyncHandler(async (_req, res) => {
  const [customers, orderStats, userEnquiryStats, guestEnquiryStats] = await Promise.all([
    User.find({ role: 'customer' }).sort({ createdAt: -1 }),
    Order.aggregate([
      { $match: { user: { $ne: null }, orderStatus: { $ne: 'cancelled' } } },
      { $sort: { createdAt: 1 } },
      {
        $group: {
          _id: '$user',
          orderCount: { $sum: 1 },
          totalSpentMinor: { $sum: '$totalMinor' },
          latestPhone: { $last: '$customerPhone' },
        },
      },
    ]),
    WhatsappEnquiry.aggregate([
      { $match: { user: { $ne: null }, status: { $ne: 'cancelled' } } },
      { $sort: { createdAt: 1 } },
      {
        $group: {
          _id: '$user',
          enquiryCount: { $sum: 1 },
          enquiryTotal: { $sum: '$totalAmount' },
          latestWhatsappPhone: { $last: '$customerPhone' },
        },
      },
    ]),
    WhatsappEnquiry.aggregate([
      { $match: { user: null, status: { $ne: 'cancelled' }, customerPhone: { $ne: '' } } },
      { $sort: { createdAt: 1 } },
      {
        $group: {
          _id: '$customerPhone',
          customerName: { $last: '$customerName' },
          customerEmail: { $last: '$customerEmail' },
          enquiryCount: { $sum: 1 },
          enquiryTotal: { $sum: '$totalAmount' },
          createdAt: { $last: '$createdAt' },
        },
      },
    ]),
  ]);

  const statMap = new Map(orderStats.map((s) => [s._id.toString(), s]));
  const enquiryMap = new Map(userEnquiryStats.map((s) => [s._id.toString(), s]));

  const registeredData = customers.map((c) => {
    const s = statMap.get(c._id.toString());
    const eq = enquiryMap.get(c._id.toString());
    const fallbackAddressPhone = (c.addresses || []).find((a) => a?.phone)?.phone || '';
    const whatsappNumber =
      eq?.latestWhatsappPhone || s?.latestPhone || c.phone || fallbackAddressPhone || '';
    return {
      id: c._id,
      name: c.name,
      email: c.email,
      phone: c.phone || fallbackAddressPhone || '',
      whatsappNumber,
      status: c.status,
      addresses: c.addresses,
      createdAt: c.createdAt,
      orderCount: (s?.orderCount || 0) + (eq?.enquiryCount || 0),
      totalSpent: fromMinorUnits(s?.totalSpentMinor || 0) + (eq?.enquiryTotal || 0),
      isGuest: false,
    };
  });

  const registeredPhones = new Set(
    registeredData
      .map((c) => String(c.whatsappNumber || c.phone || '').replace(/[^0-9]/g, '').slice(-10))
      .filter(Boolean)
  );

  const guestData = guestEnquiryStats
    .filter((g) => {
      const norm = String(g._id || '').replace(/[^0-9]/g, '').slice(-10);
      return !norm || !registeredPhones.has(norm);
    })
    .map((g) => ({
      id: `wa-${g._id}`,
      name: g.customerName || 'WhatsApp Customer',
      email: g.customerEmail || '—',
      phone: g._id,
      whatsappNumber: g._id,
      status: 'guest',
      createdAt: g.createdAt,
      orderCount: g.enquiryCount || 0,
      totalSpent: g.enquiryTotal || 0,
      isGuest: true,
    }));

  const data = [...registeredData, ...guestData].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  return sendSuccess(res, { customers: data });
});

export const updateCustomerStatus = asyncHandler(async (req, res) => {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'customer' },
    { status: req.body.status },
    { new: true }
  );
  if (!user) throw new ApiError(404, 'Customer not found');
  await recordAuditLog({
    req,
    action: 'UPDATE_CUSTOMER_STATUS',
    resourceType: 'User',
    resourceId: user._id,
    summary: `Set ${user.email} status to ${user.status}`,
  });
  return sendSuccess(res, { customer: user }, 'Customer status updated');
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (String(id).startsWith('wa-')) {
    const phone = String(id).slice(3);
    const result = await WhatsappEnquiry.deleteMany({ user: null, customerPhone: phone });
    if (!result.deletedCount) throw new ApiError(404, 'Customer not found');
    return sendSuccess(res, { id }, 'Customer removed');
  }

  const user = await User.findOneAndDelete({ _id: id, role: 'customer' });
  if (!user) throw new ApiError(404, 'Customer not found');
  return sendSuccess(res, { id: user._id }, 'Customer removed');
});

export const createStaffAccount = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'staff', permissions = [] } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);
  const staff = await User.create({
    name,
    email: email.toLowerCase().trim(),
    passwordHash,
    role,
    permissions,
  });
  return sendSuccess(
    res,
    { user: { id: staff._id, name: staff.name, email: staff.email, role: staff.role } },
    'Staff account created',
    201
  );
});

// --- Testimonials ---
export const listTestimonials = asyncHandler(async (req, res) => {
  const isAdmin = ['staff', 'super_admin'].includes(req.user?.role);
  const testimonials = await Testimonial.find(isAdmin ? {} : { isActive: true }).sort({
    displayOrder: 1,
    createdAt: -1,
  });
  return sendSuccess(res, { testimonials });
});

export const createTestimonial = asyncHandler(async (req, res) => {
  const { author, role = '', quote, rating = 5, displayOrder = 0 } = req.body;
  if (!author?.trim() || !quote?.trim()) {
    throw new ApiError(400, 'Author name and testimonial quote are required');
  }
  const parsedRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const testimonial = await Testimonial.create({
    author: author.trim(),
    role: String(role || '').trim(),
    quote: quote.trim(),
    rating: parsedRating,
    displayOrder: Number(displayOrder) || 0,
    isActive: true,
  });
  await recordAuditLog({
    req,
    action: 'CREATE_TESTIMONIAL',
    resourceType: 'Testimonial',
    resourceId: testimonial._id,
    summary: `Added testimonial by ${testimonial.author}`,
  });
  return sendSuccess(res, { testimonial }, 'Testimonial added', 201);
});

export const deleteTestimonial = asyncHandler(async (req, res) => {
  const testimonial = await Testimonial.findByIdAndDelete(req.params.id);
  if (!testimonial) throw new ApiError(404, 'Testimonial not found');
  await recordAuditLog({
    req,
    action: 'DELETE_TESTIMONIAL',
    resourceType: 'Testimonial',
    resourceId: testimonial._id,
    summary: `Deleted testimonial by ${testimonial.author}`,
  });
  return sendSuccess(res, null, 'Testimonial removed');
});
