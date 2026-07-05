'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchEncounters } from '@/lib/encounters-api';
import type { Encounter } from '@delta-hms/shared';

export default function EncountersPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Encounter[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchEncounters(accessToken, { page: 1, limit: 50 });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load encounters');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell
      title="Encounters"
      action={<Link href="/encounters/new" className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white">New encounter</Link>}
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Doctor</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No encounters</td></tr>
            ) : (
              items.map((e) => (
                <tr key={e.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3">
                    <Link href={`/encounters/${e.id}`} className="text-[var(--primary)] hover:underline">
                      {e.patient?.name ?? e.patientId}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{e.doctor?.name ?? '—'}</td>
                  <td className="px-4 py-3">{e.type}</td>
                  <td className="px-4 py-3">{e.status}</td>
                  <td className="px-4 py-3">{new Date(e.createdAt).toLocaleDateString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
