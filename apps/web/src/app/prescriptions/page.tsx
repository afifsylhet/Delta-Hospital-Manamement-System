'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchPrescriptions } from '@/lib/prescriptions-api';
import type { Prescription } from '@/lib/prescriptions-api';

export default function PrescriptionsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Prescription[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchPrescriptions(accessToken, { page: 1, limit: 50 });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load prescriptions');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell title="Prescriptions">
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Rx #</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Doctor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No prescriptions</td></tr>
            ) : (
              items.map((rx) => (
                <tr key={rx.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3">
                    <Link href={`/prescriptions/${rx.id}`} className="text-[var(--primary)] hover:underline">
                      {rx.prescriptionNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{rx.patient?.name ?? '—'}</td>
                  <td className="px-4 py-3">{rx.doctor?.name ?? '—'}</td>
                  <td className="px-4 py-3">{rx.status}</td>
                  <td className="px-4 py-3">{new Date(rx.createdAt).toLocaleDateString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
