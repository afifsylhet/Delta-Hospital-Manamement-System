'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchInvoices } from '@/lib/invoices-api';
import type { Invoice } from '@delta-hms/shared';

const STATUS_COLORS: Record<string, string> = {
  ISSUED: 'bg-blue-100 text-blue-800',
  PARTIALLY_PAID: 'bg-amber-100 text-amber-800',
  PAID: 'bg-green-100 text-green-800',
  VOID: 'bg-slate-100 text-slate-600',
};

export default function InvoicesPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Invoice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchInvoices(accessToken, { page: 1, limit: 50 });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load invoices');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell
      title="Invoices"
      action={<Link href="/invoices/new" className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white">New invoice</Link>}
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Balance</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No invoices</td></tr>
            ) : (
              items.map((inv) => (
                <tr key={inv.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link href={`/invoices/${inv.id}`} className="text-[var(--primary)] hover:underline">{inv.invoiceNumber}</Link>
                  </td>
                  <td className="px-4 py-3">{inv.patient?.name ?? '—'}</td>
                  <td className="px-4 py-3">৳{inv.grandTotal}</td>
                  <td className="px-4 py-3">৳{inv.balanceDue}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_COLORS[inv.status] ?? ''}`}>{inv.status}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
