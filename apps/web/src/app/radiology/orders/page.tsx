'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchImagingOrders } from '@/lib/radiology-api';
import type { ImagingOrderSummary } from '@/lib/radiology-api';

export default function RadiologyOrdersPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<ImagingOrderSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchImagingOrders(accessToken, { page: 1, limit: 50 });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load imaging orders');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell title="Radiology orders">
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Study</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No imaging orders</td></tr>
            ) : (
              items.map((o) => (
                <tr key={o.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3 font-medium">{o.orderNumber}</td>
                  <td className="px-4 py-3">{o.patient?.name ?? '—'}</td>
                  <td className="px-4 py-3">{o.study?.name ?? '—'}</td>
                  <td className="px-4 py-3">{o.status}</td>
                  <td className="px-4 py-3">{new Date(o.createdAt).toLocaleDateString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
