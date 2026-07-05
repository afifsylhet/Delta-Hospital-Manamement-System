import type { NextFunction, Request, Response } from 'express';
import type { NotificationListQuery, UpdateNotificationPreferencesInput } from '@delta-hms/shared';
import * as notificationsService from './notifications.service.js';

export async function listNotifications(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: NotificationListQuery }).validatedQuery!;
    const data = await notificationsService.listNotifications(req.user!.sub, query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function markRead(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await notificationsService.markNotificationRead(req.user!.sub, String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function markAllRead(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await notificationsService.markAllNotificationsRead(req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getPreferences(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await notificationsService.getNotificationPreferences(req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updatePreferences(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await notificationsService.updateNotificationPreferences(
      req.user!.sub,
      req.body as UpdateNotificationPreferencesInput,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
