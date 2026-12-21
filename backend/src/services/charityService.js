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
 * Each eligible order/enquiry is counted at most once (idempotent by document identity),
 * respecting the latest admin charity reset timestamp when present.
 */
export async function getCharityStats(session = null) {
  const settings = await Settings.findOne({ key: 'default' })
    .select('charityResetAt lastCharityCollectedAmount lastCharityClearedAt')
    .session(session);

  const orderFilter = { ...ELIGIBLE_ORDER_FILTER };
  const enquiryFilter = { ...ELIGIBLE_ENQUIRY_FILTER };

  if (settings?.charityResetAt) {
    orderFilter.createdAt = { $gt: settings.charityResetAt };
    enquiryFilter.createdAt = { $gt: settings.charityResetAt };
  }

  const [eligibleOrderCount, eligibleEnquiryCount] = await Promise.all([
    Order.countDocuments(orderFilter).session(session),
    WhatsappEnquiry.countDocuments(enquiryFilter).session(session),
  ]);

  const totalOrders = eligibleOrderCount + eligibleEnquiryCount;
  const totalCharityAmount = totalOrders * CHARITY_CONTRIBUTION_PER_ORDER;

  return {
    totalOrders,
    totalCharityAmount,
    contributionPerOrder: CHARITY_CONTRIBUTION_PER_ORDER,
    currency: 'INR',
    lastCollectedAmount: Number(settings?.lastCharityCollectedAmount) || 0,
    lastClearedAt: settings?.lastCharityClearedAt || settings?.charityResetAt || null,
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

/**
 * Clears the current collected charity fund to zero and records the cleared amount
 * as lastCharityCollectedAmount when > 0.
 */
export async function clearCharityFund(session = null) {
  const currentStats = await getCharityStats(session);
  const now = new Date();
  const updateFields = {
    charityTotal: 0,
    charityResetAt: now,
    lastCharityClearedAt: now,
  };
  if (currentStats.totalCharityAmount > 0) {
    updateFields.lastCharityCollectedAmount = currentStats.totalCharityAmount;
  }

  await Settings.findOneAndUpdate(
    { key: 'default' },
    { $set: updateFields },
    { upsert: true, session }
  );

  return getCharityStats(session);
}

/**
 * Updates the manually recorded "last collected" charity amount in Settings.
 */
export async function updateLastCharityCollected(amount, session = null) {
  const parsed = Number(amount);
  const safeAmount = Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0;

  await Settings.findOneAndUpdate(
    { key: 'default' },
    { $set: { lastCharityCollectedAmount: safeAmount } },
    { upsert: true, session }
  );

  return getCharityStats(session);
}
