import { Order } from '../models/Order.js';
import { WhatsappEnquiry } from '../models/WhatsappEnquiry.js';
import { Settings } from '../models/Settings.js';

export const CHARITY_CONTRIBUTION_PER_ORDER = 10;

export const ELIGIBLE_ORDER_FILTER = {
  orderStatus: { $in: ['confirmed', 'processing', 'packed', 'shipped', 'delivered'] },
  paymentStatus: { $nin: ['failed', 'refunded'] },
};

export const ELIGIBLE_ENQUIRY_FILTER = {
  status: { $in: ['confirmed', 'processing', 'packed', 'shipped', 'delivered'] },
};

export function isOrderEligibleForCharity(order) {
  if (!order) return false;
  const eligibleStatuses = ['confirmed', 'processing', 'packed', 'shipped', 'delivered'];
  const excludedPaymentStatuses = ['failed', 'refunded'];
  return (
    eligibleStatuses.includes(order.orderStatus) &&
    !excludedPaymentStatuses.includes(order.paymentStatus)
  );
}

/**
 * Computes real-time charity statistics directly from MongoDB orders and confirmed WhatsApp enquiries.
 * Each eligible order/enquiry is counted at most once (idempotent by document identity).
 */
export async function getCharityStats(session = null) {
  const [eligibleOrderCount, eligibleEnquiryCount] = await Promise.all([
    Order.countDocuments(ELIGIBLE_ORDER_FILTER).session(session),
    WhatsappEnquiry.countDocuments(ELIGIBLE_ENQUIRY_FILTER).session(session),
  ]);

  const totalOrders = eligibleOrderCount + eligibleEnquiryCount;
  const totalCharityAmount = totalOrders * CHARITY_CONTRIBUTION_PER_ORDER;

  return {
    totalOrders,
    totalCharityAmount,
    contributionPerOrder: CHARITY_CONTRIBUTION_PER_ORDER,
    currency: 'INR',
  };
}

/**
 * Synchronizes Settings.charityTotal with the exact calculated MongoDB total.
 */
export async function syncCharityTotals(session = null) {
  const stats = await getCharityStats(session);
  await Settings.findOneAndUpdate(
    { key: 'default' },
    { $set: { charityTotal: stats.totalCharityAmount } },
    { upsert: true, session }
  );
  return stats;
}
