'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchCashBook, fetchProfitLoss, fetchReceivables } from '@/lib/accounting-api';

export default function AccountingPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [cashBook, setCashBook] = useState<Awaited<ReturnType<typeof fetchCashBook>> | null>(null);
  const [pl, setPl] = useState<Awaited<ReturnType<typeof fetchProfitLoss>> | null>(null);
  const [receivables, setReceivables] = useState<Awaited<ReturnType<typeof fetchReceivables>> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    void Promise.all([
      fetchCashBook(accessToken),
      fetchProfitLoss(accessToken),
      fetchReceivables(accessToken),
    ])
      .then(([cb, p, r]) => { setCashBook(cb); setPl(p); setReceivables(r); })
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Failed to load'));
  }, [accessToken]);

  if (isLoading || !accessToken) return <div className="flex min-h-screen items-center justify-center">Loading…</div>;

  return (
    <DashboardShell title="Accounting">
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="grid gap-6 md:grid-cols-3">
        {pl && (
          <div className="rounded-xl border p-6">
            <h2 className="text-sm font-medium text-slate-500">Profit & Loss</h2>
            <p className="mt-2 text-2xl font-bold">৳{pl.netProfit.toFixed(2)}</p>
            <p className="mt-2 text-xs text-slate-500">Income ৳{pl.totalIncome} · Expenses ৳{pl.totalExpenses}</p>
          </div>
        )}
        {cashBook && (
          <div className="rounded-xl border p-6">
            <h2 className="text-sm font-medium text-slate-500">Today&apos;s cash book</h2>
            <p className="mt-2 text-2xl font-bold">৳{cashBook.closingBalance.toFixed(2)}</p>
            <p className="mt-2 text-xs text-slate-500">In ৳{cashBook.totalIncome} · Out ৳{cashBook.totalExpense}</p>
          </div>
        )}
        {receivables && (
          <div className="rounded-xl border p-6">
            <h2 className="text-sm font-medium text-slate-500">Receivables</h2>
            <p className="mt-2 text-2xl font-bold">৳{receivables.totalOutstanding.toFixed(2)}</p>
            <p className="mt-2 text-xs text-slate-500">{receivables.items.length} open invoices</p>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
