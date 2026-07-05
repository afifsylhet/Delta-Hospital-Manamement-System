'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchLabOrder } from '@/lib/lab-api';
import type { LabOrderDetail } from '@/lib/lab-api';

export default function LabOrderDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [order, setOrder] = useState<LabOrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchLabOrder(accessToken, id);
      setOrder(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load lab order');
    } finally {
      setLoading(false);
    }
  }, [accessToken, id]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  if (loading) {
    return (
      <DashboardShell title="Lab order">
        <p className="text-slate-500">Loading…</p>
      </DashboardShell>
    );
  }

  if (!order) {
    return (
      <DashboardShell title="Lab order">
        <p className="text-red-600">{error ?? 'Not found'}</p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={`Lab order ${order.orderNumber}`}
      action={
        <Link href="/lab/orders" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">
          Back
        </Link>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="mb-6 grid gap-4 text-sm md:grid-cols-3">
        <div><span className="text-slate-500">Patient</span><p className="font-medium">{order.patient?.name}</p></div>
        <div><span className="text-slate-500">Doctor</span><p className="font-medium">{order.doctor?.name ?? '—'}</p></div>
        <div><span className="text-slate-500">Status</span><p className="font-medium">{order.status}</p></div>
      </div>
      {order.items.map((item) => (
        <div key={item.id} className="mb-4 rounded-xl border border-[var(--border)] p-4">
          <h3 className="mb-2 font-semibold">{item.test.name} ({item.test.code})</h3>
          {item.results.length === 0 ? (
            <p className="text-sm text-slate-500">No results yet</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-slate-500">
                  <th className="py-1">Parameter</th>
                  <th className="py-1">Value</th>
                  <th className="py-1">Flag</th>
                </tr>
              </thead>
              <tbody>
                {item.results.map((r) => (
                  <tr key={r.parameterId} className="border-t border-[var(--border)]">
                    <td className="py-2">{r.parameter}</td>
                    <td className="py-2">{r.value} {r.unit}</td>
                    <td className="py-2">{r.flag}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
      {order.report && (
        <div className="rounded-xl border border-[var(--border)] p-4">
          <h3 className="mb-2 font-semibold">Report</h3>
          <p className="text-sm">{order.report.conclusion ?? '—'}</p>
        </div>
      )}
    </DashboardShell>
  );
}
