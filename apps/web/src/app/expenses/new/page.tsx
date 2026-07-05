'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchCategories } from '@/lib/categories-api';
import { createExpense } from '@/lib/expenses-api';
import type { BillingCategory } from '@delta-hms/shared';

export default function NewExpensePage() {
  const router = useRouter();
  const { accessToken, isLoading } = useRequireAuth();
  const [categories, setCategories] = useState<BillingCategory[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [paidTo, setPaidTo] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (accessToken) void fetchCategories(accessToken, { type: 'EXPENSE' }).then(setCategories);
  }, [accessToken]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setSubmitting(true);
    setError(null);
    try {
      await createExpense(accessToken, {
        categoryId,
        amount: Number(amount),
        paidTo,
        date,
        remarks: remarks || null,
      });
      router.push('/expenses');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to record expense');
      setSubmitting(false);
    }
  }

  if (isLoading || !accessToken) return <div className="flex min-h-screen items-center justify-center">Loading…</div>;

  return (
    <DashboardShell title="Record Expense" action={<Link href="/expenses" className="text-sm text-[var(--primary)] hover:underline">← Back</Link>}>
      <form onSubmit={handleSubmit} className="max-w-xl space-y-4">
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div>
          <label className="block text-sm font-medium">Category *</label>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required className="mt-1 w-full rounded-lg border px-3 py-2">
            <option value="">Select</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Paid to *</label>
          <input value={paidTo} onChange={(e) => setPaidTo(e.target.value)} required className="mt-1 w-full rounded-lg border px-3 py-2" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Amount *</label>
            <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required className="mt-1 w-full rounded-lg border px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">Date *</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required className="mt-1 w-full rounded-lg border px-3 py-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium">Remarks</label>
          <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} className="mt-1 w-full rounded-lg border px-3 py-2" />
        </div>
        <button type="submit" disabled={submitting} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-50">Save expense</button>
      </form>
    </DashboardShell>
  );
}
