'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchMedicines } from '@/lib/pharmacy-api';
import type { MedicineListItem } from '@/lib/pharmacy-api';

export default function PharmacyMedicinesPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<MedicineListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchMedicines(accessToken, { page: 1, limit: 100, activeOnly: true });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load medicines');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell
      title="Pharmacy — Medicines"
      action={
        <Link href="/pharmacy/alerts" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">
          Stock alerts
        </Link>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Generic</th>
              <th className="px-4 py-3">Strength</th>
              <th className="px-4 py-3">Form</th>
              <th className="px-4 py-3">Stock</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No medicines</td></tr>
            ) : (
              items.map((m) => (
                <tr key={m.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3 font-medium">{m.name}</td>
                  <td className="px-4 py-3">{m.genericName ?? '—'}</td>
                  <td className="px-4 py-3">{m.strength ?? '—'}</td>
                  <td className="px-4 py-3">{m.form ?? '—'}</td>
                  <td className="px-4 py-3">{m.stockQty}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
