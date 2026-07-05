import { z } from 'zod';

export const notificationCategorySchema = z.enum(['STOCK', 'FINANCE', 'SECURITY', 'CLINICAL', 'HR']);

export const notificationListQuerySchema = z.object({
  unreadOnly: z
    .preprocess((val) => {
      if (val === undefined || val === null || val === '') return undefined;
      return val === 'true' || val === '1';
    }, z.boolean().optional()),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateNotificationPreferencesSchema = z.object({
  preferences: z.array(z.object({
    category: notificationCategorySchema,
    inApp: z.boolean(),
    email: z.boolean(),
  })),
});

export type NotificationListQuery = z.infer<typeof notificationListQuerySchema>;
export type UpdateNotificationPreferencesInput = z.infer<typeof updateNotificationPreferencesSchema>;
