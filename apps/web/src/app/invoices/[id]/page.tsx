'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchInvoice } from '@/lib/invoices-api';
import { createPayment } from '@/lib/payments-api';
import type { Invoice } from '@delta-hms/shared';

export default function InvoiceDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [paying, setPaying] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setInvoice(await fetchInvoice(accessToken, id));
  }, [accessToken, id]);

  useEffect(() => {
    if (!isLoading && accessToken) {
      void load().catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Failed to load'));
    }
  }, [isLoading, accessToken, load]);

  async function handlePayment() {
    if (!accessToken || !payAmount) return;
    setPaying(true);
    setError(null);
    try {
      await createPayment(accessToken, { invoiceId: id, amount: Number(payAmount), method: 'CASH' });
      setPayAmount('');
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Payment failed');
    } finally {
      setPaying(false);
    }
  }

  if (isLoading || !accessToken) return <div className="flex min-h-screen items-center justify-center">Loading…</div>;

  return (
    <DashboardShell
      title={invoice ? `Invoice ${invoice.invoiceNumber}` : 'Invoice'}
      action={<Link href="/invoices" className="text-sm text-[var(--primary)] hover:underline">← Back</Link>}
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {invoice && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border p-6">
            <h2 className="font-semibold">Summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Patient</dt><dd>{invoice.patient?.name}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd>{invoice.status}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>৳{invoice.subtotal}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Discount</dt><dd>৳{invoice.discountTotal}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd>৳{invoice.taxTotal}</dd></div>
              <div className="flex justify-between font-medium"><dt>Grand total</dt><dd>৳{invoice.grandTotal}</dd></div>
              <div className="flex justify-between font-medium text-amber-700"><dt>Balance due</dt><dd>৳{invoice.balanceDue}</dd></div>
            </dl>
          </section>

          <section className="rounded-xl border p-6">
            <h2 className="font-semibold">Line items</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {invoice.lineItems?.map((l) => (
                <li key={l.id} className="flex justify-between border-b pb-2">
                  <span>{l.itemName} × {l.quantity}</span>
                  <span>৳{l.lineTotal}</span>
                </li>
              ))}
            </ul>

            {invoice.balanceDue > 0 && invoice.status !== 'VOID' && (
              <div className="mt-6">
                <h3 className="text-sm font-medium">Record payment</h3>
                <div className="mt-2 flex gap-2">
                  <input type="number" step="0.01" max={invoice.balanceDue} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder={`Up to ৳${invoice.balanceDue}`} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
                  <button type="button" disabled={paying || !payAmount} onClick={() => void handlePayment()} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-50">Pay</button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
