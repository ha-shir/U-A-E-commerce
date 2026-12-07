import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';

export const isRazorpayConfigured = Boolean(env.razorpay.keyId && env.razorpay.keySecret);

export function getRazorpayClient() {
  if (!isRazorpayConfigured) return null;
  return new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
}

export async function createRazorpayGatewayOrder({ amountMinor, currency = 'INR', receipt }) {
  const client = getRazorpayClient();
  if (!client) {
    return {
      isTestMode: true,
      id: `rzp_test_${crypto.randomBytes(8).toString('hex')}`,
      amount: amountMinor,
      currency,
      receipt,
      status: 'created',
    };
  }

  const order = await client.orders.create({
    amount: amountMinor,
    currency,
    receipt,
  });
  return { ...order, isTestMode: false };
}

export function verifyRazorpayPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!env.razorpay.keySecret) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpaySignature));
  } catch {
    return false;
  }
}

export function verifyRazorpayWebhookSignature(rawBodyBuffer, signatureHeader) {
  if (!env.razorpay.webhookSecret || !signatureHeader) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  } catch {
    return false;
  }
}
