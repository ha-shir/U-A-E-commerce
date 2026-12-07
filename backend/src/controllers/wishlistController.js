import { Wishlist } from '../models/Wishlist.js';
import { Product } from '../models/Product.js';
import { Cart } from '../models/Cart.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { formatProductDto } from './productController.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const doc = await Wishlist.findOne({ user: req.user._id }).populate('items.product');
  const items = (doc?.items || [])
    .filter((i) => i.product && i.product.status === 'published')
    .map((i) => formatProductDto(i.product));
  return sendSuccess(res, { items });
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');

  let doc = await Wishlist.findOne({ user: req.user._id });
  if (!doc) doc = await Wishlist.create({ user: req.user._id, items: [] });

  const exists = doc.items.some((i) => i.product.toString() === productId);
  if (!exists) {
    doc.items.push({ product: productId });
    await doc.save();
  }

  return sendSuccess(res, { added: !exists }, 'Saved to wishlist');
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const doc = await Wishlist.findOne({ user: req.user._id });
  if (doc) {
    doc.items = doc.items.filter((i) => i.product.toString() !== req.params.productId);
    await doc.save();
  }
  return sendSuccess(res, null, 'Removed from wishlist');
});

export const moveWishlistToCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product || product.status !== 'published') throw new ApiError(404, 'Product unavailable');

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

  const existing = cart.items.find((i) => i.product.toString() === productId);
  if (!existing) {
    cart.items.push({ product: productId, quantityScaled: product.minOrderScaled });
    await cart.save();
  }

  await Wishlist.updateOne(
    { user: req.user._id },
    { $pull: { items: { product: productId } } }
  );

  return sendSuccess(res, null, 'Moved to cart');
});
