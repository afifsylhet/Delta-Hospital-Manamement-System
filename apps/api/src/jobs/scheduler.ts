import cron from 'node-cron';
import { logger } from '../utils/logger.js';
import { runScheduledBackup } from '../modules/system/system.service.js';

/** In-process scheduler — no Redis (per PRD v3.1) */
export function startScheduler() {
  cron.schedule('0 6 * * *', () => {
    logger.info('Scheduled job placeholder: medicine.expiry-scan');
  });

  cron.schedule('0 2 * * *', () => {
    logger.info('Scheduled job: database_backup');
    void runScheduledBackup().catch((error) => {
      logger.error({ error }, 'Scheduled backup failed');
    });
  });

  cron.schedule('*/5 * * * *', () => {
    logger.debug('Scheduled job placeholder: notification.email-dispatch');
  });

  logger.info('node-cron scheduler started');
}
