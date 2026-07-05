'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchPharmacyAlerts } from '@/lib/pharmacy-api';
import type { PharmacyAlerts } from '@/lib/pharmacy-api';

export default function PharmacyAlertsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [alerts, setAlerts] = useState<PharmacyAlerts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchPharmacyAlerts(accessToken);
      setAlerts(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load alerts');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell
      title="Pharmacy — Alerts"
      action={
        <Link href="/pharmacy/medicines" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">
          Medicines
        </Link>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : alerts ? (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-[var(--border)] p-4">
            <h2 className="mb-3 font-semibold">Low stock</h2>
            {alerts.lowStock.length === 0 ? (
              <p className="text-sm text-slate-500">No low-stock items</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {alerts.lowStock.map((item) => (
                  <li key={item.medicineId} className="flex justify-between">
                    <span>{item.name}</span>
                    <span className="text-red-600">{item.quantity} units</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-xl border border-[var(--border)] p-4">
            <h2 className="mb-3 font-semibold">Expiring soon</h2>
            {alerts.expiring.length === 0 ? (
              <p className="text-sm text-slate-500">No expiring batches</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {alerts.expiring.map((item, i) => (
                  <li key={`${item.batchNumber}-${i}`} className="flex justify-between gap-2">
                    <span>{item.medicine} ({item.batchNumber})</span>
                    <span className="text-amber-600">{item.expiryDate}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </DashboardShell>
  );
}
