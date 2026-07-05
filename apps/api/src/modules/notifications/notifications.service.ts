import { prisma, type NotificationCategory, type Prisma } from '@delta-hms/database';
import type { NotificationListQuery, UpdateNotificationPreferencesInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';

const CATEGORIES: NotificationCategory[] = ['STOCK', 'FINANCE', 'SECURITY', 'CLINICAL', 'HR'];

function formatNotification(n: {
  id: string;
  category: string;
  title: string;
  body: string;
  actionUrl: string | null;
  readAt: Date | null;
  createdAt: Date;
}) {
  return {
    id: n.id,
    category: n.category,
    title: n.title,
    body: n.body,
    actionUrl: n.actionUrl,
    readAt: n.readAt?.toISOString() ?? null,
    isRead: n.readAt != null,
    createdAt: n.createdAt.toISOString(),
  };
}

export async function listNotifications(userId: string, query: NotificationListQuery) {
  const { page, limit, unreadOnly } = query;
  const skip = (page - 1) * limit;
  const where: Prisma.NotificationWhereInput = {
    userId,
    ...(unreadOnly ? { readAt: null } : {}),
  };
  const [items, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return {
    items: items.map(formatNotification),
    unreadCount,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function markNotificationRead(userId: string, id: string) {
  const notification = await prisma.notification.findFirst({ where: { id, userId } });
  if (!notification) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
  const updated = await prisma.notification.update({
    where: { id },
    data: { readAt: new Date() },
  });
  return formatNotification(updated);
}

export async function markAllNotificationsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return { updated: result.count };
}

export async function getNotificationPreferences(userId: string) {
  const prefs = await prisma.notificationPreference.findMany({ where: { userId } });
  const prefMap = new Map(prefs.map((p) => [p.category, p]));
  return CATEGORIES.map((category) => {
    const p = prefMap.get(category);
    return { category, inApp: p?.inApp ?? true, email: p?.email ?? false };
  });
}

export async function updateNotificationPreferences(userId: string, input: UpdateNotificationPreferencesInput) {
  for (const pref of input.preferences) {
    await prisma.notificationPreference.upsert({
      where: { userId_category: { userId, category: pref.category } },
      create: { userId, category: pref.category, inApp: pref.inApp, email: pref.email },
      update: { inApp: pref.inApp, email: pref.email },
    });
  }
  return getNotificationPreferences(userId);
}
