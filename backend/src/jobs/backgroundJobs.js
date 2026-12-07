import { env } from '../config/env.js';
import { releaseExpiredReservations } from '../services/inventoryService.js';
import { reconcilePendingPayments } from '../controllers/paymentController.js';
import { logger } from '../utils/logger.js';

let reservationTimer = null;
let reconciliationTimer = null;

export function startBackgroundJobs() {
  if (env.nodeEnv === 'test') return;

  reservationTimer = setInterval(async () => {
    try {
      const released = await releaseExpiredReservations();
      if (released > 0) {
        logger.info('Released expired stock reservations', { count: released });
      }
    } catch (err) {
      logger.error('Error releasing expired stock reservations', { error: err.message });
    }
  }, 60 * 1000);

  reconciliationTimer = setInterval(async () => {
    try {
      const count = await reconcilePendingPayments();
      if (count > 0) {
        logger.info('Reconciled pending Razorpay payments', { count });
      }
    } catch (err) {
      logger.error('Error in payment reconciliation job', { error: err.message });
    }
  }, env.reconciliationIntervalMinutes * 60 * 1000);
}

export function stopBackgroundJobs() {
  if (reservationTimer) clearInterval(reservationTimer);
  if (reconciliationTimer) clearInterval(reconciliationTimer);
}
