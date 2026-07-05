'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchDoctors } from '@/lib/doctors-api';
import type { Doctor } from '@delta-hms/shared';

export default function DoctorsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Doctor[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDoctors(accessToken, { q: q || undefined, page: 1, limit: 50 });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  }, [accessToken, q]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell
      title="Doctors"
      action={
        <Link href="/doctors/new" className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white">
          Add doctor
        </Link>
      }
    >
      <div className="mb-4 flex gap-3">
        <input
          type="search"
          placeholder="Search name, specialty…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[240px] flex-1 rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        />
        <button type="button" onClick={() => void load()} className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">Search</button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Specialty</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Fee</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No doctors found</td></tr>
            ) : (
              items.map((d) => (
                <tr key={d.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3">
                    <Link href={`/doctors/${d.id}`} className="font-medium text-[var(--primary)] hover:underline">{d.name}</Link>
                  </td>
                  <td className="px-4 py-3">{d.specialty ?? '—'}</td>
                  <td className="px-4 py-3">{d.department?.name ?? '—'}</td>
                  <td className="px-4 py-3">৳{d.consultationFee}</td>
                  <td className="px-4 py-3">{d.isActive ? 'Active' : 'Inactive'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
