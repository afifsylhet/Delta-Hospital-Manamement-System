import cron from 'node-cron';
import { logger } from '../utils/logger.js';

/** In-process scheduler — no Redis (per PRD v3.1) */
export function startScheduler() {
  cron.schedule('0 6 * * *', () => {
    logger.info('Scheduled job placeholder: medicine.expiry-scan');
  });

  cron.schedule('*/5 * * * *', () => {
    logger.debug('Scheduled job placeholder: notification.email-dispatch');
  });

  logger.info('node-cron scheduler started');
}
