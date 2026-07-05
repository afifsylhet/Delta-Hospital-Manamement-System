'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { dispensePrescription, fetchPrescription } from '@/lib/prescriptions-api';
import type { Prescription } from '@/lib/prescriptions-api';

export default function PrescriptionDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [rx, setRx] = useState<Prescription | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dispensing, setDispensing] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchPrescription(accessToken, id);
      setRx(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load prescription');
    } finally {
      setLoading(false);
    }
  }, [accessToken, id]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  async function handleDispenseAll() {
    if (!accessToken || !rx?.items?.length) return;
    setDispensing(true);
    setError(null);
    try {
      const items = rx.items
        .filter((i) => i.dispensedQty < i.quantity)
        .map((i) => ({ itemId: i.id, quantity: i.quantity - i.dispensedQty }));
      if (items.length === 0) return;
      await dispensePrescription(accessToken, id, { items });
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Dispense failed');
    } finally {
      setDispensing(false);
    }
  }

  if (loading) {
    return (
      <DashboardShell title="Prescription">
        <p className="text-slate-500">Loading…</p>
      </DashboardShell>
    );
  }

  if (!rx) {
    return (
      <DashboardShell title="Prescription">
        <p className="text-red-600">{error ?? 'Not found'}</p>
      </DashboardShell>
    );
  }

  const canDispense = rx.status === 'ACTIVE' && rx.items?.some((i) => i.dispensedQty < i.quantity);

  return (
    <DashboardShell
      title={`Prescription ${rx.prescriptionNumber}`}
      action={
        <div className="flex gap-2">
          <Link href="/prescriptions" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">
            Back
          </Link>
          {canDispense && (
            <button
              type="button"
              disabled={dispensing}
              onClick={() => void handleDispenseAll()}
              className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {dispensing ? 'Dispensing…' : 'Dispense all'}
            </button>
          )}
        </div>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="mb-6 grid gap-4 text-sm md:grid-cols-3">
        <div><span className="text-slate-500">Patient</span><p className="font-medium">{rx.patient?.name}</p></div>
        <div><span className="text-slate-500">Doctor</span><p className="font-medium">{rx.doctor?.name}</p></div>
        <div><span className="text-slate-500">Status</span><p className="font-medium">{rx.status}</p></div>
      </div>
      {rx.notes && <p className="mb-4 text-sm text-slate-600">{rx.notes}</p>}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Medicine</th>
              <th className="px-4 py-3">Dosage</th>
              <th className="px-4 py-3">Frequency</th>
              <th className="px-4 py-3">Qty</th>
              <th className="px-4 py-3">Dispensed</th>
            </tr>
          </thead>
          <tbody>
            {(rx.items ?? []).map((item) => (
              <tr key={item.id} className="border-t border-[var(--border)]">
                <td className="px-4 py-3">{item.medicineName}</td>
                <td className="px-4 py-3">{item.dosage ?? '—'}</td>
                <td className="px-4 py-3">{item.frequency ?? '—'}</td>
                <td className="px-4 py-3">{item.quantity}</td>
                <td className="px-4 py-3">{item.dispensedQty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
