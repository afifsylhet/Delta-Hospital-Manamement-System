'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/lib/notifications-api';
import type { Notification } from '@/lib/notifications-api';

export default function NotificationsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchNotifications(accessToken, { page: 1, limit: 50 });
      setItems(data.items);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  async function handleMarkRead(id: string) {
    if (!accessToken) return;
    await markNotificationRead(accessToken, id);
    await load();
  }

  async function handleMarkAllRead() {
    if (!accessToken) return;
    await markAllNotificationsRead(accessToken);
    await load();
  }

  return (
    <DashboardShell
      title="Notifications"
      action={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={() => void handleMarkAllRead()}
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm"
          >
            Mark all read ({unreadCount})
          </button>
        ) : undefined
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-3">
        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : items.length === 0 ? (
          <p className="text-slate-500">No notifications</p>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border border-[var(--border)] p-4 ${!n.isRead ? 'bg-teal-50/50 dark:bg-teal-950/20' : ''}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">{n.category} · {new Date(n.createdAt).toLocaleString()}</p>
                  <p className="font-medium">{n.title}</p>
                  <p className="mt-1 text-sm text-slate-600">{n.body}</p>
                  {n.actionUrl && (
                    <Link href={n.actionUrl} className="mt-2 inline-block text-sm text-[var(--primary)] hover:underline">
                      View
                    </Link>
                  )}
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => void handleMarkRead(n.id)}
                    className="shrink-0 text-xs text-[var(--primary)] hover:underline"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
