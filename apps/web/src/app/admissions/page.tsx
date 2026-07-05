'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchAdmissions } from '@/lib/admissions-api';
import type { Admission } from '@/lib/admissions-api';

export default function AdmissionsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Admission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ADMITTED' | ''>('ADMITTED');

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchAdmissions(accessToken, {
        page: 1,
        limit: 50,
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load admissions');
    } finally {
      setLoading(false);
    }
  }, [accessToken, statusFilter]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell
      title="Admissions"
      action={
        <div className="flex gap-2">
          <Link href="/beds" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">Beds</Link>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ADMITTED' | '')}
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
          >
            <option value="ADMITTED">Active only</option>
            <option value="">All statuses</option>
          </select>
        </div>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Admission #</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Ward / Bed</th>
              <th className="px-4 py-3">Doctor</th>
              <th className="px-4 py-3">LOS (days)</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No admissions</td></tr>
            ) : (
              items.map((a) => (
                <tr key={a.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3">
                    <Link href={`/admissions/${a.id}`} className="text-[var(--primary)] hover:underline">
                      {a.admissionNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{a.patient?.name ?? '—'}</td>
                  <td className="px-4 py-3">
                    {a.bed ? `${a.bed.ward.name} / ${a.bed.bedNumber}` : '—'}
                  </td>
                  <td className="px-4 py-3">{a.doctor?.name ?? '—'}</td>
                  <td className="px-4 py-3">{a.lengthOfStayDays}</td>
                  <td className="px-4 py-3">{a.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
