'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchDashboard } from '@/lib/dashboard-api';
import type { DashboardOverview } from '@/lib/dashboard-api';

export default function DashboardPage() {
  const { user, accessToken, isLoading } = useRequireAuth();
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    try {
      const overview = await fetchDashboard(accessToken);
      setData(overview);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load dashboard');
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  if (isLoading || !user) {
    return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading…</div>;
  }

  return (
    <DashboardShell
      title="Dashboard"
      action={
        data && data.unreadNotifications > 0 ? (
          <Link href="/notifications" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">
            {data.unreadNotifications} unread
          </Link>
        ) : undefined
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <p className="mb-6 text-slate-600">Welcome back, <strong>{user.name}</strong></p>

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.kpis.map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-[var(--border)] p-4">
                <p className="text-sm text-slate-500">{kpi.label}</p>
                <p className="mt-1 text-2xl font-bold">
                  {typeof kpi.value === 'number' && kpi.label.toLowerCase().includes('balance') || kpi.label.includes('Revenue') || kpi.label.includes('Expenses') || kpi.label.includes('Receivables') || kpi.label.includes('Collections')
                    ? `৳${Number(kpi.value).toLocaleString()}`
                    : kpi.value}
                </p>
                {kpi.href && (
                  <Link href={kpi.href} className="mt-2 inline-block text-xs text-[var(--primary)] hover:underline">View</Link>
                )}
              </div>
            ))}
          </div>

          {data.actionItems.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 text-sm font-semibold uppercase text-slate-500">Action items</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.actionItems.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="rounded-xl border border-[var(--border)] p-4 hover:bg-[var(--muted)]"
                  >
                    <p className="font-medium">{item.title}</p>
                    <p className="text-2xl font-bold text-[var(--primary)]">{item.count}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {data.recentInvoices.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 text-sm font-semibold uppercase text-slate-500">Recent invoices</h2>
              <div className="overflow-hidden rounded-xl border border-[var(--border)]">
                <table className="w-full text-left text-sm">
                  <tbody>
                    {data.recentInvoices.map((inv) => (
                      <tr key={inv.id} className="border-t border-[var(--border)] first:border-t-0">
                        <td className="px-4 py-3">
                          <Link href={`/invoices/${inv.id}`} className="text-[var(--primary)] hover:underline">{inv.invoiceNumber}</Link>
                        </td>
                        <td className="px-4 py-3">{inv.patient ?? '—'}</td>
                        <td className="px-4 py-3">৳{inv.grandTotal.toLocaleString()}</td>
                        <td className="px-4 py-3">{inv.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}
