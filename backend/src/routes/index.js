import { Router } from 'express';
import {
  registerCustomer,
  loginCustomer,
  loginAdmin,
  refreshSession,
  logout,
  getMe,
  updateProfile,
  addAddress,
  deleteAddress,
  forgotPassword,
  resetPassword,
  changePassword,
} from '../controllers/authController.js';
import {
  listCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import {
  listProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  addProductVariant,
  uploadMedia,
  shareProductOgPage,
} from '../controllers/productController.js';
import { getInventoryOverview, adjustInventory } from '../controllers/inventoryController.js';
import {
  getCart,
  addOrUpdateCartItem,
  removeCartItem,
  applyCouponToCart,
  mergeGuestCart,
} from '../controllers/cartController.js';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  moveWishlistToCart,
} from '../controllers/wishlistController.js';
import {
  createOrder,
  getMyOrders,
  getOrderByNumber,
  listAdminOrders,
  updateOrderStatus,
  updateAdminOrderItems,
  clearAllAdminOrders,
  deleteAdminOrder,
  cancelMyOrder,
  restockReturnedOrder,
} from '../controllers/orderController.js';
import {
  verifyRazorpayPayment,
  retryOrderPayment,
  handleRazorpayWebhook,
  listPayments,
  createRefund,
} from '../controllers/paymentController.js';
import {
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  validateCouponCode,
} from '../controllers/couponController.js';
import {
  listBanners,
  createBanner,
  updateBanner,
  reorderBanners,
  deleteBanner,
  listTestimonials,
  createTestimonial,
  deleteTestimonial,
  listCollections,
  upsertCollection,
  deleteCollection,
  getHomepageContent,
  updateHomepageSection,
  getPublicSettings,
  updateSettings,
  getCharityStats,
  clearCharityFund,
  updateLastCharityCollected,
  listShippingZones,
  upsertShippingZone,
  deleteShippingZone,
  listProductReviews,
  createReview,
  listAdminReviews,
  moderateReview,
  listCustomers,
  updateCustomerStatus,
  deleteCustomer,
  createStaffAccount,
} from '../controllers/cmsController.js';
import { getDashboardAnalytics, exportOrdersCsv } from '../controllers/analyticsController.js';
import {
  getPublicFabricShowcase,
  updateFabricShowcase,
  addShowcaseVariant,
  updateShowcaseVariant,
  deleteShowcaseVariant,
} from '../controllers/fabricShowcaseController.js';
import {
  createWhatsappEnquiry,
  getMyWhatsappEnquiries,
  listWhatsappEnquiries,
  updateWhatsappEnquiryStatus,
  markWhatsappEnquiryRead,
  updateWhatsappEnquiryItems,
  deleteWhatsappEnquiry,
} from '../controllers/enquiryController.js';
import { requireAuth, optionalAuth, requireAdmin, requireRole } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { uploadImage } from '../middleware/upload.js';
import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  addressSchema,
  categorySchema,
  productSchema,
  variantSchema,
  cartItemInputSchema,
  checkoutSchema,
  couponSchema,
  reviewSchema,
} from '../validators/schemas.js';

const router = Router();

/**
 * Sets Edge CDN + browser stale-while-revalidate caching on public unauthenticated GETs.
 */
function edgeCache(sMaxAge = 60, swr = 300) {
  return (req, res, next) => {
    if (req.method === 'GET' && !req.headers.authorization && !req.cookies?.accessToken) {
      res.setHeader(
        'Cache-Control',
        `public, max-age=30, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`
      );
    }
    next();
  };
}

// --- Auth ---
router.post('/auth/register', authRateLimiter, validate(registerSchema), registerCustomer);
router.post('/auth/login', authRateLimiter, validate(loginSchema), loginCustomer);
router.post('/auth/admin/login', authRateLimiter, validate(loginSchema), loginAdmin);
router.post('/auth/refresh', refreshSession);
router.post('/auth/logout', logout);
router.post('/auth/forgot-password', authRateLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/auth/reset-password', authRateLimiter, validate(resetPasswordSchema), resetPassword);
router.get('/auth/me', requireAuth, getMe);
router.patch('/auth/me', requireAuth, updateProfile);
router.post('/auth/change-password', requireAuth, validate(changePasswordSchema), changePassword);
router.post('/auth/addresses', requireAuth, validate(addressSchema), addAddress);
router.delete('/auth/addresses/:addressId', requireAuth, deleteAddress);

// --- Users (Admin) ---
router.get('/users/customers', requireAuth, requireAdmin, listCustomers);
router.patch('/users/customers/:id/status', requireAuth, requireAdmin, updateCustomerStatus);
router.delete('/users/customers/:id', requireAuth, requireAdmin, deleteCustomer);
router.post('/users/staff', requireAuth, requireRole('super_admin'), createStaffAccount);

// --- Categories ---
router.get('/categories', edgeCache(5, 15), optionalAuth, listCategories);
router.get('/categories/:slug', edgeCache(60, 300), getCategoryBySlug);
router.post('/categories', requireAuth, requireAdmin, validate(categorySchema), createCategory);
router.patch('/categories/:id', requireAuth, requireAdmin, validate(categorySchema.partial()), updateCategory);
router.delete('/categories/:id', requireAuth, requireAdmin, deleteCategory);

// --- Products & Media ---
router.get('/products', edgeCache(60, 300), optionalAuth, listProducts);
router.get('/products/:slug', edgeCache(60, 300), optionalAuth, getProductBySlug);
router.get('/share/product/:slug', shareProductOgPage);
router.post('/products', requireAuth, requireAdmin, validate(productSchema), createProduct);
router.patch('/products/:id', requireAuth, requireAdmin, validate(productSchema.partial()), updateProduct);
router.delete('/products/:id', requireAuth, requireAdmin, deleteProduct);
router.post('/products/:id/variants', requireAuth, requireAdmin, validate(variantSchema), addProductVariant);
router.post('/products/upload', requireAuth, requireAdmin, uploadImage.array('images', 10), uploadMedia);

// --- Collections ---
router.get('/collections', edgeCache(60, 300), optionalAuth, listCollections);
router.post('/collections', requireAuth, requireAdmin, upsertCollection);
router.patch('/collections/:id', requireAuth, requireAdmin, upsertCollection);
router.delete('/collections/:id', requireAuth, requireAdmin, deleteCollection);

// --- Inventory ---
router.get('/inventory', requireAuth, requireAdmin, getInventoryOverview);
router.post('/inventory/adjust', requireAuth, requireAdmin, adjustInventory);

// --- Cart ---
router.get('/cart', optionalAuth, getCart);
router.post('/cart/items', optionalAuth, validate(cartItemInputSchema), addOrUpdateCartItem);
router.delete('/cart/items/:itemId', optionalAuth, removeCartItem);
router.post('/cart/coupon', optionalAuth, applyCouponToCart);
router.post('/cart/merge', requireAuth, mergeGuestCart);

// --- Wishlist ---
router.get('/wishlist', requireAuth, getWishlist);
router.post('/wishlist', requireAuth, addToWishlist);
router.delete('/wishlist/:productId', requireAuth, removeFromWishlist);
router.post('/wishlist/:productId/move-to-cart', requireAuth, moveWishlistToCart);

// --- Orders ---
router.post('/orders', requireAuth, validate(checkoutSchema), createOrder);
router.get('/orders/my', requireAuth, getMyOrders);
router.get('/orders/:orderNumber', optionalAuth, getOrderByNumber);
router.post('/orders/:id/cancel', requireAuth, cancelMyOrder);
router.get('/admin/orders', requireAuth, requireAdmin, listAdminOrders);
router.delete('/admin/orders/clear-all', requireAuth, requireAdmin, clearAllAdminOrders);
router.delete('/admin/orders/:id', requireAuth, requireAdmin, deleteAdminOrder);
router.patch('/admin/orders/:id/status', requireAuth, requireAdmin, updateOrderStatus);
router.patch('/admin/orders/:id/items', requireAuth, requireAdmin, updateAdminOrderItems);
router.post('/admin/orders/:id/restock', requireAuth, requireAdmin, restockReturnedOrder);

// --- Payments, Refunds & Webhooks ---
router.post('/payments/verify', optionalAuth, verifyRazorpayPayment);
router.post('/payments/retry/:orderId', optionalAuth, retryOrderPayment);
router.get('/payments', requireAuth, requireAdmin, listPayments);
router.post('/refunds', requireAuth, requireAdmin, createRefund);
router.post('/webhooks/razorpay', handleRazorpayWebhook);

// --- Banners & Homepage CMS ---
router.get('/banners', optionalAuth, listBanners);
router.post('/banners', requireAuth, requireAdmin, createBanner);
router.put('/banners/reorder', requireAuth, requireAdmin, reorderBanners);
router.patch('/banners/:id', requireAuth, requireAdmin, updateBanner);
router.delete('/banners/:id', requireAuth, requireAdmin, deleteBanner);
router.get('/homepage', optionalAuth, getHomepageContent);
router.put('/homepage/:key', requireAuth, requireAdmin, updateHomepageSection);

// --- Testimonials ---
router.get('/testimonials', edgeCache(60, 300), optionalAuth, listTestimonials);
router.post('/testimonials', requireAuth, requireAdmin, createTestimonial);
router.delete('/testimonials/:id', requireAuth, requireAdmin, deleteTestimonial);

// --- Coupons ---
router.post('/coupons/validate', optionalAuth, validateCouponCode);
router.get('/coupons', requireAuth, requireAdmin, listCoupons);
router.post('/coupons', requireAuth, requireAdmin, validate(couponSchema), createCoupon);
router.patch('/coupons/:id', requireAuth, requireAdmin, validate(couponSchema.partial()), updateCoupon);
router.delete('/coupons/:id', requireAuth, requireAdmin, deleteCoupon);

// --- Shipping ---
router.get('/shipping/zones', listShippingZones);
router.post('/shipping/zones', requireAuth, requireAdmin, upsertShippingZone);
router.patch('/shipping/zones/:id', requireAuth, requireAdmin, upsertShippingZone);
router.delete('/shipping/zones/:id', requireAuth, requireAdmin, deleteShippingZone);

// --- Reviews ---
router.get('/reviews/product/:productId', listProductReviews);
router.post('/reviews', requireAuth, validate(reviewSchema), createReview);
router.get('/admin/reviews', requireAuth, requireAdmin, listAdminReviews);
router.patch('/admin/reviews/:id', requireAuth, requireAdmin, moderateReview);

// --- Settings & Charity ---
router.get('/settings', getPublicSettings);
router.put('/settings', requireAuth, requireAdmin, updateSettings);
router.get('/charity/stats', getCharityStats);
router.post('/admin/charity/clear', requireAuth, requireAdmin, clearCharityFund);
router.put('/admin/charity/last-collected', requireAuth, requireAdmin, updateLastCharityCollected);

// --- Analytics & Reports ---
router.get('/admin/analytics', requireAuth, requireAdmin, getDashboardAnalytics);
router.get('/admin/analytics/export-orders', requireAuth, requireAdmin, exportOrdersCsv);

// --- Interactive 3D Fabric Showcase ---
router.get('/fabric-showcase', optionalAuth, getPublicFabricShowcase);
router.put('/fabric-showcase', requireAuth, requireAdmin, updateFabricShowcase);
router.post('/fabric-showcase/variants', requireAuth, requireAdmin, addShowcaseVariant);
router.patch('/fabric-showcase/variants/:variantId', requireAuth, requireAdmin, updateShowcaseVariant);
router.delete('/fabric-showcase/variants/:variantId', requireAuth, requireAdmin, deleteShowcaseVariant);

// --- WhatsApp Booking / Enquiry Notifications ---
router.post('/enquiries/whatsapp', optionalAuth, createWhatsappEnquiry);
router.get('/enquiries/my', requireAuth, getMyWhatsappEnquiries);
router.get('/admin/enquiries', requireAuth, requireAdmin, listWhatsappEnquiries);
router.patch('/admin/enquiries/:id/status', requireAuth, requireAdmin, updateWhatsappEnquiryStatus);
router.patch('/admin/enquiries/:id/read', requireAuth, requireAdmin, markWhatsappEnquiryRead);
router.patch('/admin/enquiries/:id/items', requireAuth, requireAdmin, updateWhatsappEnquiryItems);
router.delete('/admin/enquiries/:id', requireAuth, requireAdmin, deleteWhatsappEnquiry);

export default router;
