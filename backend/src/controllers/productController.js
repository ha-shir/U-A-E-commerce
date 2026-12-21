import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { ProductVariant } from '../models/ProductVariant.js';
import { Category } from '../models/Category.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { toMinorUnits, fromMinorUnits, toScaledQty, fromScaledQty } from '../utils/precision.js';
import { uploadBufferToCloudinary, safeDeleteCloudinaryImage } from '../services/cloudinaryService.js';
import { recordAuditLog } from '../services/auditService.js';
import { productOgHandler } from './productOgController.js';

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatProductDto(doc, variants = []) {
  const obj = doc.toObject ? doc.toObject() : doc;
  const regularPrice = fromMinorUnits(obj.regularPriceMinor);
  const salePrice = obj.salePriceMinor !== null && obj.salePriceMinor !== undefined ? fromMinorUnits(obj.salePriceMinor) : null;
  const effectivePrice = salePrice !== null ? salePrice : regularPrice;
  const availableQty = Math.max(0, fromScaledQty(obj.stockScaled - obj.reservedScaled));

  return {
    ...obj,
    regularPrice,
    salePrice,
    price: effectivePrice,
    stockQuantity: fromScaledQty(obj.stockScaled),
    reservedQuantity: fromScaledQty(obj.reservedScaled),
    availableQuantity: availableQty,
    minOrderQuantity: fromScaledQty(obj.minOrderScaled),
    quantityIncrement: fromScaledQty(obj.incrementScaled),
    lowStockThreshold: fromScaledQty(obj.lowStockThresholdScaled),
    inStock: availableQty > 0,
    colorVariants: Array.isArray(obj.colorVariants)
      ? obj.colorVariants.map((cv) => ({
          ...cv,
          sku: cv.sku || '',
          price:
            cv.priceMinor !== null && cv.priceMinor !== undefined
              ? fromMinorUnits(cv.priceMinor)
              : null,
        }))
      : [],
    variants: variants.map((v) => {
      const vo = v.toObject ? v.toObject() : v;
      const vAvail = Math.max(0, fromScaledQty(vo.stockScaled - vo.reservedScaled));
      return {
        ...vo,
        price: fromMinorUnits(vo.priceMinor),
        stockQuantity: fromScaledQty(vo.stockScaled),
        availableQuantity: vAvail,
        inStock: vAvail > 0 && vo.isActive,
      };
    }),
  };
}

async function resolveCategoryBySlug(rawSlug) {
  if (!rawSlug) return null;
  const s = rawSlug.toString().toLowerCase().trim();
  const candidates = [s];
  if (s.endsWith('ies')) candidates.push(s.slice(0, -3) + 'y');
  else if (s.endsWith('s') && s.length > 2) candidates.push(s.slice(0, -1));
  else candidates.push(`${s}s`);
  if (s.endsWith('y') && !s.endsWith('ey')) candidates.push(s.slice(0, -1) + 'ies');

  return Category.findOne({ slug: { $in: candidates } });
}

export const listProducts = asyncHandler(async (req, res) => {
  const {
    category,
    subcategory,
    q,
    color,
    material,
    minPrice,
    maxPrice,
    inStock,
    featured,
    newArrival,
    trending,
    dyeable,
    status,
    sort = 'newest',
    page = 1,
    limit = 24,
  } = req.query;

  const isAdmin = ['staff', 'super_admin'].includes(req.user?.role);
  const filter = {};

  if (isAdmin && status) {
    filter.status = status;
  } else if (!isAdmin) {
    filter.status = 'published';
    filter.isVisible = true;
  }

  if (category && category !== 'all') {
    const cat = await resolveCategoryBySlug(category);
    if (cat) {
      if (cat.parentCategory) {
        filter.subcategory = cat._id;
      } else {
        filter.mainCategory = cat._id;
      }
    } else {
      return sendSuccess(res, { products: [], total: 0, page: 1, totalPages: 0 });
    }
  }

  if (subcategory) {
    const sub = await resolveCategoryBySlug(subcategory);
    if (sub) filter.subcategory = sub._id;
    else return sendSuccess(res, { products: [], total: 0, page: 1, totalPages: 0 });
  }

  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { material: regex }, { sku: regex }, { shortDescription: regex }];
  }

  if (color) filter.color = new RegExp(`^${color.trim()}$`, 'i');
  if (material) filter.material = new RegExp(material.trim(), 'i');
  if (featured === 'true') filter.isFeatured = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (trending === 'true') filter.isTrending = true;
  if (dyeable === 'true') filter.isDyeable = true;

  if (minPrice || maxPrice) {
    filter.regularPriceMinor = {};
    if (minPrice) filter.regularPriceMinor.$gte = toMinorUnits(minPrice);
    if (maxPrice) filter.regularPriceMinor.$lte = toMinorUnits(maxPrice);
  }

  if (inStock === 'true') {
    filter.$expr = { $gt: [{ $subtract: ['$stockScaled', '$reservedScaled'] }, 0] };
  }

  const sortMap = {
    newest: { createdAt: -1 },
    'price-asc': { regularPriceMinor: 1 },
    'price-desc': { regularPriceMinor: -1 },
    'name-asc': { name: 1 },
    featured: { isFeatured: -1, createdAt: -1 },
  };

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));

  const [docs, total] = await Promise.all([
    Product.find(filter)
      .populate('mainCategory', 'name slug')
      .populate('subcategory', 'name slug')
      .sort(sortMap[sort] || sortMap.newest)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  const productIds = docs.map((d) => d._id);
  const allVariants = await ProductVariant.find({ product: { $in: productIds }, isActive: true });
  const variantsByProduct = new Map();
  allVariants.forEach((v) => {
    const key = v.product.toString();
    if (!variantsByProduct.has(key)) variantsByProduct.set(key, []);
    variantsByProduct.get(key).push(v);
  });

  const formatted = docs.map((d) => formatProductDto(d, variantsByProduct.get(d._id.toString()) || []));

  return sendSuccess(res, {
    products: formatted,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const rawKey = String(req.params.slug || '').trim();
  const query = mongoose.Types.ObjectId.isValid(rawKey)
    ? { $or: [{ slug: rawKey.toLowerCase() }, { _id: rawKey }] }
    : { slug: rawKey.toLowerCase() };
  const product = await Product.findOne(query)
    .populate('mainCategory', 'name slug')
    .populate('subcategory', 'name slug');

  if (!product) throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');

  const isAdmin = ['staff', 'super_admin'].includes(req.user?.role);
  if (!isAdmin && (product.status !== 'published' || !product.isVisible)) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  const variants = await ProductVariant.find({ product: product._id, isActive: true });
  return sendSuccess(res, { product: formatProductDto(product, variants) });
});

function defaultIncrementForUnit(unit) {
  return ['meter', 'gram', 'kilogram'].includes(unit) ? 0.5 : 1;
}

export const createProduct = asyncHandler(async (req, res) => {
  const b = req.body;
  const slug = b.slug ? slugify(b.slug) : slugify(b.name);
  const autoSku = `UA-${slug.replace(/[^a-z0-9]/g, '').slice(0, 6).toUpperCase() || 'ITEM'}-${Date.now()
    .toString(36)
    .toUpperCase()
    .slice(-4)}`;
  const incrementValue = b.quantityIncrement ?? defaultIncrementForUnit(b.sellingUnit);

  const sanitizedColorVariants = Array.isArray(b.colorVariants)
    ? b.colorVariants.map((cv) => {
        const hasCustomPrice =
          cv.price !== '' && cv.price !== null && cv.price !== undefined && !isNaN(Number(cv.price));
        return {
          name: (cv.name || '').trim(),
          hex: (cv.hex || '#F4EFE6').trim(),
          sku: (cv.sku || '').trim().toUpperCase(),
          priceMinor: hasCustomPrice
            ? toMinorUnits(Number(cv.price))
            : cv.priceMinor !== null && cv.priceMinor !== undefined
              ? Number(cv.priceMinor)
              : null,
          images: Array.isArray(cv.images) ? cv.images : [],
        };
      })
    : [];

  const product = await Product.create({
    name: b.name,
    slug,
    sku: (b.sku?.trim() || autoSku).toUpperCase(),
    mainCategory: b.mainCategory,
    subcategory: b.subcategory || null,
    shortDescription: b.shortDescription,
    description: b.description,
    images: b.images || [],
    colorVariants: sanitizedColorVariants,
    regularPriceMinor: toMinorUnits(b.regularPrice),
    salePriceMinor: b.salePrice !== null && b.salePrice !== undefined ? toMinorUnits(b.salePrice) : null,
    sellingUnit: b.sellingUnit,
    customUnitLabel: b.customUnitLabel,
    material: b.material,
    fabricWidth: b.fabricWidth,
    color: b.color,
    colorHex: b.colorHex,
    pattern: b.pattern,
    careInstructions: b.careInstructions,
    stockScaled: toScaledQty(b.stockQuantity),
    minOrderScaled: toScaledQty(b.minOrderQuantity),
    incrementScaled: toScaledQty(incrementValue),
    lowStockThresholdScaled: toScaledQty(b.lowStockThreshold),
    hasVariants: b.hasVariants,
    isFeatured: b.isFeatured,
    isNewArrival: b.isNewArrival,
    isTrending: b.isTrending,
    isDyeable: b.isDyeable,
    hasWatermark: true,
    isVisible: b.isVisible,
    status: b.status,
    seoTitle: b.seoTitle,
    seoDescription: b.seoDescription,
  });

  await recordAuditLog({
    req,
    action: 'CREATE_PRODUCT',
    resourceType: 'Product',
    resourceId: product._id,
    summary: `Created product ${product.name} (${product.sku})`,
  });

  return sendSuccess(res, { product: formatProductDto(product) }, 'Product created', 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const b = req.body;
  const existing = await Product.findById(id);
  if (!existing) throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');

  const updates = {};
  const directFields = [
    'name',
    'mainCategory',
    'subcategory',
    'shortDescription',
    'description',
    'sellingUnit',
    'customUnitLabel',
    'material',
    'fabricWidth',
    'color',
    'colorHex',
    'pattern',
    'careInstructions',
    'hasVariants',
    'isFeatured',
    'isNewArrival',
    'isTrending',
    'isDyeable',
    'hasWatermark',
    'isVisible',
    'status',
    'seoTitle',
    'seoDescription',
    'images',
  ];
  directFields.forEach((f) => {
    if (b[f] !== undefined) updates[f] = b[f];
  });

  if (Array.isArray(b.colorVariants)) {
    updates.colorVariants = b.colorVariants.map((cv) => {
      const hasCustomPrice =
        cv.price !== '' && cv.price !== null && cv.price !== undefined && !isNaN(Number(cv.price));
      return {
        name: (cv.name || '').trim(),
        hex: (cv.hex || '#F4EFE6').trim(),
        sku: (cv.sku || '').trim().toUpperCase(),
        priceMinor: hasCustomPrice
          ? toMinorUnits(Number(cv.price))
          : cv.priceMinor !== null && cv.priceMinor !== undefined
            ? Number(cv.priceMinor)
            : null,
        images: Array.isArray(cv.images) ? cv.images : [],
      };
    });
  }

  if (b.slug) updates.slug = slugify(b.slug);
  if (b.sku && b.sku.trim()) updates.sku = b.sku.trim().toUpperCase();
  if (b.regularPrice !== undefined) updates.regularPriceMinor = toMinorUnits(b.regularPrice);
  if (b.salePrice !== undefined) {
    updates.salePriceMinor = b.salePrice !== null ? toMinorUnits(b.salePrice) : null;
  }
  if (b.stockQuantity !== undefined) updates.stockScaled = toScaledQty(b.stockQuantity);
  if (b.minOrderQuantity !== undefined) updates.minOrderScaled = toScaledQty(b.minOrderQuantity);
  if (b.quantityIncrement !== undefined) updates.incrementScaled = toScaledQty(b.quantityIncrement);
  if (b.lowStockThreshold !== undefined) updates.lowStockThresholdScaled = toScaledQty(b.lowStockThreshold);

  const updated = await Product.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  const variants = await ProductVariant.find({ product: id });

  await recordAuditLog({
    req,
    action: 'UPDATE_PRODUCT',
    resourceType: 'Product',
    resourceId: updated._id,
    summary: `Updated product ${updated.name}`,
  });

  return sendSuccess(res, { product: formatProductDto(updated, variants) }, 'Product updated');
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');

  await ProductVariant.deleteMany({ product: product._id });
  for (const img of product.images || []) {
    if (img.publicId) await safeDeleteCloudinaryImage(img.publicId);
  }

  await recordAuditLog({
    req,
    action: 'DELETE_PRODUCT',
    resourceType: 'Product',
    resourceId: product._id,
    summary: `Deleted product ${product.name}`,
  });

  return sendSuccess(res, null, 'Product deleted');
});

export const addProductVariant = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');

  const { sku, attributes, price, stockQuantity, image, isActive } = req.body;
  const combinationKey = [
    attributes.color,
    attributes.material,
    attributes.fabricWidth,
    attributes.pattern,
    attributes.packSize,
  ]
    .map((v) => (v || '').trim().toLowerCase())
    .join('|');

  const duplicate = await ProductVariant.exists({ product: product._id, combinationKey });
  if (duplicate) {
    throw new ApiError(409, 'A variant with this exact attribute combination already exists', 'DUPLICATE_VARIANT');
  }

  const variant = await ProductVariant.create({
    product: product._id,
    sku: sku.toUpperCase(),
    attributes,
    combinationKey,
    priceMinor: toMinorUnits(price),
    stockScaled: toScaledQty(stockQuantity),
    image: image || { url: '', publicId: '' },
    isActive: isActive !== undefined ? isActive : true,
  });

  if (!product.hasVariants) {
    product.hasVariants = true;
    await product.save();
  }

  return sendSuccess(res, { variant }, 'Variant added', 201);
});

export const uploadMedia = asyncHandler(async (req, res) => {
  const files = req.files?.length ? req.files : req.file ? [req.file] : [];
  if (files.length === 0) {
    throw new ApiError(400, 'No image file provided', 'NO_FILE');
  }

  const folder = req.body.folder || 'maison-etoffe/products';
  const uploaded = await Promise.all(
    files.map((f) => uploadBufferToCloudinary(f.buffer, folder))
  );

  return sendSuccess(res, { images: uploaded }, 'Images uploaded', 201);
});

export const shareProductOgPage = asyncHandler(async (req, res) => {
  return productOgHandler(req, res);
});
