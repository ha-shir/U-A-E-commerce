import { Product } from '../models/Product.js';
import { ProductVariant } from '../models/ProductVariant.js';
import { InventoryLog } from '../models/InventoryLog.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { toScaledQty, fromScaledQty } from '../utils/precision.js';
import { recordAuditLog } from '../services/auditService.js';

export const getInventoryOverview = asyncHandler(async (req, res) => {
  const products = await Product.find({ status: { $ne: 'archived' } })
    .populate('mainCategory', 'name slug')
    .sort({ stockScaled: 1 });

  const items = products.map((p) => {
    const availScaled = Math.max(0, p.stockScaled - p.reservedScaled);
    return {
      id: p._id,
      name: p.name,
      sku: p.sku,
      category: p.mainCategory?.name || '',
      sellingUnit: p.sellingUnit,
      currentStock: fromScaledQty(p.stockScaled),
      reservedStock: fromScaledQty(p.reservedScaled),
      availableStock: fromScaledQty(availScaled),
      lowStockThreshold: fromScaledQty(p.lowStockThresholdScaled),
      isOutOfStock: availScaled <= 0,
      isLowStock: availScaled > 0 && availScaled <= p.lowStockThresholdScaled,
    };
  });

  const logs = await InventoryLog.find()
    .populate('product', 'name sku')
    .populate('performedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(50);

  return sendSuccess(res, {
    items,
    logs: logs.map((l) => ({
      ...l.toObject(),
      delta: fromScaledQty(l.deltaScaled),
      balanceAfter: fromScaledQty(l.balanceAfterScaled),
    })),
  });
});

export const adjustInventory = asyncHandler(async (req, res) => {
  const { productId, variantId, deltaQuantity, type = 'adjustment', note = '' } = req.body;
  const deltaScaled = toScaledQty(deltaQuantity);

  if (variantId) {
    const variant = await ProductVariant.findById(variantId);
    if (!variant) throw new ApiError(404, 'Variant not found');
    const nextStock = variant.stockScaled + deltaScaled;
    if (nextStock < variant.reservedScaled) {
      throw new ApiError(400, 'Stock cannot drop below currently reserved quantity', 'INVALID_STOCK');
    }
    variant.stockScaled = nextStock;
    await variant.save();

    await InventoryLog.create({
      product: variant.product,
      variant: variant._id,
      type,
      deltaScaled,
      balanceAfterScaled: variant.stockScaled,
      referenceType: 'ManualAdjustment',
      note,
      performedBy: req.user._id,
    });

    await recordAuditLog({
      req,
      action: 'ADJUST_INVENTORY',
      resourceType: 'ProductVariant',
      resourceId: variant._id,
      summary: `Adjusted variant ${variant.sku} by ${deltaQuantity}`,
    });

    return sendSuccess(res, { stockQuantity: fromScaledQty(variant.stockScaled) }, 'Variant stock updated');
  }

  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');
  const nextStock = product.stockScaled + deltaScaled;
  if (nextStock < product.reservedScaled) {
    throw new ApiError(400, 'Stock cannot drop below currently reserved quantity', 'INVALID_STOCK');
  }

  product.stockScaled = nextStock;
  await product.save();

  await InventoryLog.create({
    product: product._id,
    type,
    deltaScaled,
    balanceAfterScaled: product.stockScaled,
    referenceType: 'ManualAdjustment',
    note,
    performedBy: req.user._id,
  });

  await recordAuditLog({
    req,
    action: 'ADJUST_INVENTORY',
    resourceType: 'Product',
    resourceId: product._id,
    summary: `Adjusted ${product.sku} by ${deltaQuantity} (${note})`,
  });

  return sendSuccess(res, { stockQuantity: fromScaledQty(product.stockScaled) }, 'Product stock updated');
});
