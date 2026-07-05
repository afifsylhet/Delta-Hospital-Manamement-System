'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchOutstanding } from '@/lib/payments-api';

export default function OutstandingPaymentsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Awaited<ReturnType<typeof fetchOutstanding>>>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setItems(await fetchOutstanding(accessToken));
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) {
      void load().catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Failed to load'));
    }
  }, [isLoading, accessToken, load]);

  const total = items.reduce((s, i) => s + i.balanceDue, 0);

  return (
    <DashboardShell title="Outstanding Balances">
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <p className="mb-4 text-sm text-slate-600">Total outstanding: <strong>৳{total.toFixed(2)}</strong></p>
      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Due</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No outstanding invoices</td></tr>
            ) : (
              items.map((inv) => (
                <tr key={inv.invoiceId} className="border-t">
                  <td className="px-4 py-3">
                    <Link href={`/invoices/${inv.invoiceId}`} className="text-[var(--primary)] hover:underline">{inv.invoiceNumber}</Link>
                  </td>
                  <td className="px-4 py-3">{inv.patient.name}</td>
                  <td className="px-4 py-3">৳{inv.grandTotal}</td>
                  <td className="px-4 py-3 font-medium text-amber-700">৳{inv.balanceDue}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
