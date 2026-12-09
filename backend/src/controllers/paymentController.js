import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Refund } from '../models/Refund.js';
import { WebhookEvent } from '../models/WebhookEvent.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  createRazorpayGatewayOrder,
  getRazorpayClient,
} from '../services/paymentService.js';
import {
  runWithOptionalTransaction,
  commitOrderStockDeduction,
} from '../services/inventoryService.js';
import { toMinorUnits, fromMinorUnits } from '../utils/precision.js';
import { recordAuditLog } from '../services/auditService.js';
import { syncCharityTotals } from '../services/charityService.js';

export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found', 'ORDER_NOT_FOUND');

  const isValid = verifyRazorpayPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  if (!isValid) {
    await Payment.findOneAndUpdate(
      { order: order._id, razorpayOrderId },
      { status: 'failed', failureReason: 'Invalid payment signature' }
    );
    order.paymentStatus = 'failed';
    await order.save();
    throw new ApiError(400, 'Payment signature verification failed', 'INVALID_SIGNATURE');
  }

  await runWithOptionalTransaction(async (session) => {
    await Payment.findOneAndUpdate(
      { order: order._id, razorpayOrderId },
      {
        razorpayPaymentId,
        razorpaySignature,
        status: 'captured',
      },
      { session }
    );

    order.paymentStatus = 'paid';
    order.charityCounted = true;
    if (order.orderStatus === 'pending') {
      order.orderStatus = 'confirmed';
      order.statusHistory.push({
        status: 'confirmed',
        note: 'Payment verified via Razorpay',
      });
    }
    await commitOrderStockDeduction(order, req.user?._id || null, session);
    await order.save({ session });
    await syncCharityTotals(session);
  });

  return sendSuccess(res, { order }, 'Payment verified and order confirmed');
});

export const retryOrderPayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentStatus === 'paid') {
    throw new ApiError(400, 'Order is already paid', 'ALREADY_PAID');
  }

  const gatewayOrder = await createRazorpayGatewayOrder({
    amountMinor: order.totalMinor,
    currency: 'INR',
    receipt: order.orderNumber,
  });

  order.razorpayOrderId = gatewayOrder.id;
  order.paymentStatus = 'pending';
  await order.save();

  await Payment.create({
    order: order._id,
    provider: 'razorpay',
    razorpayOrderId: gatewayOrder.id,
    amountMinor: order.totalMinor,
    status: 'created',
  });

  return sendSuccess(res, { gatewayOrder }, 'Payment retry initialized');
});

export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody;

  if (!rawBody || !verifyRazorpayWebhookSignature(rawBody, signature)) {
    throw new ApiError(400, 'Invalid webhook signature', 'INVALID_WEBHOOK_SIGNATURE');
  }

  const payload = JSON.parse(rawBody.toString('utf8'));
  const eventId = req.headers['x-razorpay-event-id'] || payload.id || `${payload.event}_${Date.now()}`;

  // Idempotent event check
  const existingEvent = await WebhookEvent.findOne({ eventId });
  if (existingEvent && existingEvent.status === 'processed') {
    return sendSuccess(res, { duplicate: true }, 'Webhook already processed');
  }

  const eventRecord =
    existingEvent ||
    (await WebhookEvent.create({
      provider: 'razorpay',
      eventId,
      eventType: payload.event,
      payload,
      status: 'received',
    }));

  try {
    const paymentEntity = payload.payload?.payment?.entity;
    if (payload.event === 'payment.captured' && paymentEntity) {
      const order = await Order.findOne({ razorpayOrderId: paymentEntity.order_id });
      if (order && order.paymentStatus !== 'paid') {
        await runWithOptionalTransaction(async (session) => {
          await Payment.findOneAndUpdate(
            { order: order._id, razorpayOrderId: paymentEntity.order_id },
            {
              razorpayPaymentId: paymentEntity.id,
              status: 'captured',
              rawPayload: paymentEntity,
            },
            { session }
          );
          order.paymentStatus = 'paid';
          order.charityCounted = true;
          if (order.orderStatus === 'pending') {
            order.orderStatus = 'confirmed';
            order.statusHistory.push({
              status: 'confirmed',
              note: 'Payment captured via Razorpay webhook',
            });
          }
          await commitOrderStockDeduction(order, null, session);
          await order.save({ session });
          await syncCharityTotals(session);
        });
      }
    } else if (payload.event === 'payment.failed' && paymentEntity) {
      const order = await Order.findOne({ razorpayOrderId: paymentEntity.order_id });
      if (order && order.paymentStatus !== 'paid') {
        order.paymentStatus = 'failed';
        order.charityCounted = false;
        await order.save();
        await syncCharityTotals();
        await Payment.findOneAndUpdate(
          { order: order._id, razorpayOrderId: paymentEntity.order_id },
          { status: 'failed', failureReason: paymentEntity.error_description || 'Payment failed' }
        );
      }
    }

    eventRecord.status = 'processed';
    eventRecord.processedAt = new Date();
    await eventRecord.save();
  } catch (err) {
    eventRecord.status = 'failed';
    eventRecord.error = err.message;
    await eventRecord.save();
    throw err;
  }

  return sendSuccess(res, { processed: true }, 'Webhook processed');
});

export const listPayments = asyncHandler(async (_req, res) => {
  const payments = await Payment.find()
    .populate('order', 'orderNumber customerName customerEmail orderStatus paymentStatus')
    .sort({ createdAt: -1 })
    .limit(100);
  return sendSuccess(res, {
    payments: payments.map((p) => ({
      ...p.toObject(),
      amount: fromMinorUnits(p.amountMinor),
    })),
  });
});

export const createRefund = asyncHandler(async (req, res) => {
  const { orderId, amount, reason = '' } = req.body;
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');

  const amountMinor = amount ? toMinorUnits(amount) : order.totalMinor;
  if (amountMinor > order.totalMinor) {
    throw new ApiError(400, 'Refund amount cannot exceed order total', 'INVALID_REFUND_AMOUNT');
  }

  const payment = await Payment.findOne({ order: order._id, status: 'captured' });
  let razorpayRefundId = '';

  const client = getRazorpayClient();
  if (client && payment?.razorpayPaymentId) {
    const rzpRefund = await client.payments.refund(payment.razorpayPaymentId, {
      amount: amountMinor,
      notes: { reason },
    });
    razorpayRefundId = rzpRefund.id;
  }

  const refund = await Refund.create({
    order: order._id,
    payment: payment?._id || null,
    razorpayRefundId,
    amountMinor,
    reason,
    status: 'processed',
    processedBy: req.user._id,
  });

  order.paymentStatus = amountMinor >= order.totalMinor ? 'refunded' : 'partially_refunded';
  if (order.paymentStatus === 'refunded') {
    order.charityCounted = false;
  }
  await order.save();
  await syncCharityTotals();

  await recordAuditLog({
    req,
    action: 'CREATE_REFUND',
    resourceType: 'Refund',
    resourceId: refund._id,
    summary: `Refunded ₹${fromMinorUnits(amountMinor)} for ${order.orderNumber}`,
  });

  return sendSuccess(res, { refund }, 'Refund processed', 201);
});

export const reconcilePendingPayments = async () => {
  const client = getRazorpayClient();
  if (!client) return 0;

  const pendingOrders = await Order.find({
    paymentMethod: 'razorpay',
    paymentStatus: 'pending',
    razorpayOrderId: { $ne: '' },
  }).limit(25);

  let reconciled = 0;
  for (const order of pendingOrders) {
    try {
      const paymentsRes = await client.orders.fetchPayments(order.razorpayOrderId);
      const captured = paymentsRes.items?.find((p) => p.status === 'captured');
      if (captured) {
        await runWithOptionalTransaction(async (session) => {
          order.paymentStatus = 'paid';
          order.charityCounted = true;
          if (order.orderStatus === 'pending') {
            order.orderStatus = 'confirmed';
            order.statusHistory.push({
              status: 'confirmed',
              note: 'Recovered via payment reconciliation job',
            });
          }
          await commitOrderStockDeduction(order, null, session);
          await order.save({ session });
          await syncCharityTotals(session);
        });
        reconciled++;
      }
    } catch {
      // continue reconciling remaining orders
    }
  }
  return reconciled;
};
