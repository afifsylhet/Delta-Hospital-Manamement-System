'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchCategories } from '@/lib/categories-api';
import { createInvoice } from '@/lib/invoices-api';
import { searchPatients } from '@/lib/patients-api';
import type { BillingCategory } from '@delta-hms/shared';

export default function NewInvoicePage() {
  const router = useRouter();
  const { accessToken, isLoading } = useRequireAuth();
  const [categories, setCategories] = useState<BillingCategory[]>([]);
  const [patientQuery, setPatientQuery] = useState('');
  const [patientId, setPatientId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [initialAmount, setInitialAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [patientOptions, setPatientOptions] = useState<{ id: string; patientNumber: string; name: string }[]>([]);

  useEffect(() => {
    if (accessToken) void fetchCategories(accessToken, { type: 'INCOME' }).then(setCategories);
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken || patientQuery.length < 2) return;
    const t = setTimeout(() => void searchPatients(accessToken, patientQuery).then(setPatientOptions), 300);
    return () => clearTimeout(t);
  }, [accessToken, patientQuery]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken || !patientId || !categoryId) return;
    setSubmitting(true);
    setError(null);
    try {
      const cat = categories.find((c) => c.id === categoryId);
      const inv = await createInvoice(accessToken, {
        patientId,
        lineItems: [{ categoryId, quantity, unitPrice: cat?.defaultPrice, lineDiscount: 0 }],
        initialPayment: initialAmount
          ? { amount: Number(initialAmount), method: 'CASH' }
          : undefined,
      });
      router.push(`/invoices/${inv.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to create invoice');
      setSubmitting(false);
    }
  }

  if (isLoading || !accessToken) return <div className="flex min-h-screen items-center justify-center">Loading…</div>;

  return (
    <DashboardShell title="New Invoice" action={<Link href="/invoices" className="text-sm text-[var(--primary)] hover:underline">← Back</Link>}>
      <form onSubmit={handleSubmit} className="max-w-xl space-y-4">
        {error && <p className="text-sm text-red-600">{error}</p>}

        <div>
          <label className="block text-sm font-medium">Patient *</label>
          <input value={patientQuery} onChange={(e) => setPatientQuery(e.target.value)} placeholder="Search patient…" className="mt-1 w-full rounded-lg border px-3 py-2" />
          {patientOptions.length > 0 && (
            <ul className="mt-1 max-h-32 overflow-auto rounded-lg border">
              {patientOptions.map((p) => (
                <li key={p.id}>
                  <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => { setPatientId(p.id); setPatientQuery(`${p.patientNumber} — ${p.name}`); setPatientOptions([]); }}>
                    {p.patientNumber} — {p.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium">Service category *</label>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2">
            <option value="">Select category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name} (৳{c.defaultPrice})</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium">Quantity</label>
          <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="mt-1 w-full rounded-lg border px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium">Initial payment (optional)</label>
          <input type="number" step="0.01" value={initialAmount} onChange={(e) => setInitialAmount(e.target.value)} placeholder="Cash collected now" className="mt-1 w-full rounded-lg border px-3 py-2" />
        </div>

        <button type="submit" disabled={submitting || !patientId || !categoryId} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-50">
          {submitting ? 'Creating…' : 'Create invoice'}
        </button>
      </form>
    </DashboardShell>
  );
}
