import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { ProductVariant } from '../models/ProductVariant.js';
import { InventoryLog } from '../models/InventoryLog.js';
import { StockReservation } from '../models/StockReservation.js';
import { ApiError } from '../utils/apiResponse.js';
import { env } from '../config/env.js';

export async function runWithOptionalTransaction(fn) {
  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
    const result = await fn(session);
    await session.commitTransaction();
    return result;
  } catch (err) {
    if (session?.inTransaction()) {
      await session.abortTransaction();
    }
    // Fallback if MongoDB is a standalone instance without replica set transactions
    if (err.message?.includes('Transaction numbers are only allowed on a replica set')) {
      return fn(null);
    }
    throw err;
  } finally {
    if (session) await session.endSession();
  }
}

export async function reserveStockForItems({ items, userId = null, sessionId = '', orderId = null, session = null }) {
  const expiresAt = new Date(Date.now() + env.stockReservationMinutes * 60 * 1000);

  for (const item of items) {
    if (item.variant) {
      const updated = await ProductVariant.findOneAndUpdate(
        {
          _id: item.variant,
          isActive: true,
          $expr: { $gte: [{ $subtract: ['$stockScaled', '$reservedScaled'] }, item.qtyScaled] },
        },
        { $inc: { reservedScaled: item.qtyScaled } },
        { new: true, session }
      );
      if (!updated) {
        throw new ApiError(409, 'Insufficient available variant stock for reservation', 'INSUFFICIENT_STOCK');
      }
      await InventoryLog.create(
        [
          {
            product: item.product,
            variant: item.variant,
            type: 'reservation',
            deltaScaled: -item.qtyScaled,
            balanceAfterScaled: updated.stockScaled - updated.reservedScaled,
            referenceType: orderId ? 'Order' : 'Reservation',
            referenceId: orderId ? orderId.toString() : sessionId,
            performedBy: userId,
          },
        ],
        { session }
      );
    } else {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          status: 'published',
          $expr: { $gte: [{ $subtract: ['$stockScaled', '$reservedScaled'] }, item.qtyScaled] },
        },
        { $inc: { reservedScaled: item.qtyScaled } },
        { new: true, session }
      );
      if (!updated) {
        throw new ApiError(409, 'Insufficient available product stock for reservation', 'INSUFFICIENT_STOCK');
      }
      await InventoryLog.create(
        [
          {
            product: item.product,
            variant: null,
            type: 'reservation',
            deltaScaled: -item.qtyScaled,
            balanceAfterScaled: updated.stockScaled - updated.reservedScaled,
            referenceType: orderId ? 'Order' : 'Reservation',
            referenceId: orderId ? orderId.toString() : sessionId,
            performedBy: userId,
          },
        ],
        { session }
      );
    }
  }

  const [reservation] = await StockReservation.create(
    [
      {
        sessionId,
        user: userId,
        order: orderId,
        items,
        status: 'active',
        expiresAt,
      },
    ],
    { session }
  );

  return reservation;
}

export async function commitOrderStockDeduction(order, performedBy = null, session = null) {
  if (order.stockDeducted) return order;

  const activeReservation = await StockReservation.findOne({
    order: order._id,
    status: 'active',
  }).session(session);

  for (const item of order.items) {
    if (item.variant) {
      const incObj = activeReservation
        ? { stockScaled: -item.quantityScaled, reservedScaled: -item.quantityScaled }
        : { stockScaled: -item.quantityScaled };

      const filter = activeReservation
        ? { _id: item.variant, stockScaled: { $gte: item.quantityScaled } }
        : {
            _id: item.variant,
            $expr: { $gte: [{ $subtract: ['$stockScaled', '$reservedScaled'] }, item.quantityScaled] },
          };

      const updated = await ProductVariant.findOneAndUpdate(filter, { $inc: incObj }, { new: true, session });
      if (!updated) {
        throw new ApiError(409, `Insufficient variant stock to confirm ${item.productName}`, 'INSUFFICIENT_STOCK');
      }
      await InventoryLog.create(
        [
          {
            product: item.product,
            variant: item.variant,
            type: 'deduction',
            deltaScaled: -item.quantityScaled,
            balanceAfterScaled: updated.stockScaled,
            referenceType: 'Order',
            referenceId: order.orderNumber,
            performedBy,
          },
        ],
        { session }
      );
    } else {
      const incObj = activeReservation
        ? { stockScaled: -item.quantityScaled, reservedScaled: -item.quantityScaled }
        : { stockScaled: -item.quantityScaled };

      const filter = activeReservation
        ? { _id: item.product, stockScaled: { $gte: item.quantityScaled } }
        : {
            _id: item.product,
            $expr: { $gte: [{ $subtract: ['$stockScaled', '$reservedScaled'] }, item.quantityScaled] },
          };

      const updated = await Product.findOneAndUpdate(filter, { $inc: incObj }, { new: true, session });
      if (!updated) {
        throw new ApiError(409, `Insufficient stock to confirm ${item.productName}`, 'INSUFFICIENT_STOCK');
      }
      await InventoryLog.create(
        [
          {
            product: item.product,
            variant: null,
            type: 'deduction',
            deltaScaled: -item.quantityScaled,
            balanceAfterScaled: updated.stockScaled,
            referenceType: 'Order',
            referenceId: order.orderNumber,
            performedBy,
          },
        ],
        { session }
      );
    }
  }

  if (activeReservation) {
    activeReservation.status = 'committed';
    await activeReservation.save({ session });
  }

  order.stockDeducted = true;
  await order.save({ session });
  return order;
}

export async function releaseReservation(reservation, nextStatus = 'released', session = null) {
  if (!reservation || reservation.status !== 'active') return;

  for (const item of reservation.items) {
    if (item.variant) {
      const updated = await ProductVariant.findOneAndUpdate(
        { _id: item.variant, reservedScaled: { $gte: item.qtyScaled } },
        { $inc: { reservedScaled: -item.qtyScaled } },
        { new: true, session }
      );
      if (updated) {
        await InventoryLog.create(
          [
            {
              product: item.product,
              variant: item.variant,
              type: 'release',
              deltaScaled: item.qtyScaled,
              balanceAfterScaled: updated.stockScaled - updated.reservedScaled,
              referenceType: 'Reservation',
              referenceId: reservation._id.toString(),
            },
          ],
          { session }
        );
      }
    } else {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, reservedScaled: { $gte: item.qtyScaled } },
        { $inc: { reservedScaled: -item.qtyScaled } },
        { new: true, session }
      );
      if (updated) {
        await InventoryLog.create(
          [
            {
              product: item.product,
              variant: null,
              type: 'release',
              deltaScaled: item.qtyScaled,
              balanceAfterScaled: updated.stockScaled - updated.reservedScaled,
              referenceType: 'Reservation',
              referenceId: reservation._id.toString(),
            },
          ],
          { session }
        );
      }
    }
  }

  reservation.status = nextStatus;
  await reservation.save({ session });
}

export async function restoreOrderStock(order, performedBy = null, logType = 'restock', session = null) {
  if (order.stockRestored) return order;

  // Release any active reservation first if stock was never deducted
  if (!order.stockDeducted) {
    const activeRes = await StockReservation.findOne({ order: order._id, status: 'active' }).session(session);
    if (activeRes) {
      await releaseReservation(activeRes, 'released', session);
    }
    order.stockRestored = true;
    await order.save({ session });
    return order;
  }

  for (const item of order.items) {
    if (item.variant) {
      const updated = await ProductVariant.findByIdAndUpdate(
        item.variant,
        { $inc: { stockScaled: item.quantityScaled } },
        { new: true, session }
      );
      if (updated) {
        await InventoryLog.create(
          [
            {
              product: item.product,
              variant: item.variant,
              type: logType,
              deltaScaled: item.quantityScaled,
              balanceAfterScaled: updated.stockScaled,
              referenceType: 'Order',
              referenceId: order.orderNumber,
              performedBy,
            },
          ],
          { session }
        );
      }
    } else {
      const updated = await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stockScaled: item.quantityScaled } },
        { new: true, session }
      );
      if (updated) {
        await InventoryLog.create(
          [
            {
              product: item.product,
              variant: null,
              type: logType,
              deltaScaled: item.quantityScaled,
              balanceAfterScaled: updated.stockScaled,
              referenceType: 'Order',
              referenceId: order.orderNumber,
              performedBy,
            },
          ],
          { session }
        );
      }
    }
  }

  order.stockRestored = true;
  await order.save({ session });
  return order;
}

export async function releaseExpiredReservations() {
  const expired = await StockReservation.find({
    status: 'active',
    expiresAt: { $lte: new Date() },
  });
  for (const res of expired) {
    await runWithOptionalTransaction((session) => releaseReservation(res, 'expired', session));
  }
  return expired.length;
}
