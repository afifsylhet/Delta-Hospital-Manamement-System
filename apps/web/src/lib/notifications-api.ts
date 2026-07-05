import type { NotificationListQuery, UpdateNotificationPreferencesInput } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface Notification {
  id: string;
  category: string;
  title: string;
  body: string;
  actionUrl: string | null;
  readAt: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationListResult {
  items: Notification[];
  unreadCount: number;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function fetchNotifications(token: string, query: NotificationListQuery = { page: 1, limit: 20 }) {
  const qs = new URLSearchParams();
  if (query.unreadOnly) qs.set('unreadOnly', 'true');
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 20));
  return apiRequest<NotificationListResult>(`/notifications?${qs.toString()}`, { token });
}

export function markNotificationRead(token: string, id: string) {
  return apiRequest<Notification>(`/notifications/${id}/read`, { method: 'PATCH', token });
}

export function markAllNotificationsRead(token: string) {
  return apiRequest<{ updated: number }>('/notifications/read-all', { method: 'POST', token });
}

export function updateNotificationPreferences(token: string, data: UpdateNotificationPreferencesInput) {
  return apiRequest('/notifications/preferences', { method: 'PATCH', token, body: JSON.stringify(data) });
}
