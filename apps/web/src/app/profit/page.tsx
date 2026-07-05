'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { createWithdrawal, fetchProfitSummary } from '@/lib/profit-api';

export default function ProfitPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof fetchProfitSummary>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function load() {
    if (!accessToken) return;
    void fetchProfitSummary(accessToken).then(setSummary);
  }

  useEffect(() => {
    if (!isLoading && accessToken) load();
  }, [isLoading, accessToken]);

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setSubmitting(true);
    setError(null);
    try {
      await createWithdrawal(accessToken, {
        amount: Number(amount),
        withdrawalDate: new Date().toISOString().slice(0, 10),
        recipientName: recipient,
        paymentMethod: 'CASH',
      });
      setAmount('');
      setRecipient('');
      load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Withdrawal failed');
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading || !accessToken) return <div className="flex min-h-screen items-center justify-center">Loading…</div>;

  return (
    <DashboardShell title="Profit Management">
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {summary && (
        <div className="mb-8 grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-teal-200 bg-teal-50 p-6">
            <p className="text-sm text-teal-700">Current balance</p>
            <p className="text-3xl font-bold text-teal-900">৳{summary.currentBalance.toFixed(2)}</p>
          </div>
          <div className="rounded-xl border p-6">
            <p className="text-sm text-slate-500">Accrued profit</p>
            <p className="text-xl font-semibold">৳{summary.accruedProfit.toFixed(2)}</p>
          </div>
          <div className="rounded-xl border p-6">
            <p className="text-sm text-slate-500">Total withdrawn</p>
            <p className="text-xl font-semibold">৳{summary.totalWithdrawn.toFixed(2)}</p>
          </div>
          <div className="rounded-xl border p-6">
            <p className="text-sm text-slate-500">Salaries paid</p>
            <p className="text-xl font-semibold">৳{summary.totalSalaries.toFixed(2)}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleWithdraw} className="max-w-md space-y-4 rounded-xl border p-6">
        <h2 className="font-semibold">Withdraw profit</h2>
        <input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Recipient name" required className="w-full rounded-lg border px-3 py-2 text-sm" />
        <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" required className="w-full rounded-lg border px-3 py-2 text-sm" />
        <button type="submit" disabled={submitting} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-50">
          {submitting ? 'Processing…' : 'Withdraw'}
        </button>
      </form>
    </DashboardShell>
  );
}
