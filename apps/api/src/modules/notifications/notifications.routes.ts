import { Router } from 'express';
import { notificationListQuerySchema, updateNotificationPreferencesSchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as notificationsController from './notifications.controller.js';

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);

notificationsRouter.get('/', validateQuery(notificationListQuerySchema), notificationsController.listNotifications);
notificationsRouter.get('/preferences', notificationsController.getPreferences);
notificationsRouter.patch(
  '/preferences',
  validateBody(updateNotificationPreferencesSchema),
  notificationsController.updatePreferences,
);
notificationsRouter.post('/read-all', notificationsController.markAllRead);
notificationsRouter.patch('/:id/read', notificationsController.markRead);
