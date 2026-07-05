'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchExpenses } from '@/lib/expenses-api';
import type { Expense } from '@delta-hms/shared';

export default function ExpensesPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Expense[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    const data = await fetchExpenses(accessToken, { page: 1, limit: 50 });
    setItems(data.items);
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) {
      void load().catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Failed to load'));
    }
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell title="Expenses" action={<Link href="/expenses/new" className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white">Record expense</Link>}>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <table className="w-full text-left text-sm">
        <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Voucher</th>
            <th className="px-4 py-3">Paid to</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Amount</th>
            <th className="px-4 py-3">Date</th>
          </tr>
        </thead>
        <tbody>
          {items.map((e) => (
            <tr key={e.id} className="border-t">
              <td className="px-4 py-3 font-mono text-xs">{e.voucherNumber}</td>
              <td className="px-4 py-3">{e.paidTo}</td>
              <td className="px-4 py-3">{e.category?.name ?? '—'}</td>
              <td className="px-4 py-3">৳{e.amount}</td>
              <td className="px-4 py-3">{e.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </DashboardShell>
  );
}
