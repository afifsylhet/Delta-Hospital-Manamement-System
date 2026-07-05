'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchPatients } from '@/lib/patients-api';
import type { Patient, PatientListQuery } from '@delta-hms/shared';

const TYPE_COLORS: Record<string, string> = {
  OUTPATIENT: 'bg-blue-100 text-blue-800',
  INPATIENT: 'bg-purple-100 text-purple-800',
};

export default function PatientsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Patient[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPatients(accessToken, {
        q: q || undefined,
        type: (type || undefined) as PatientListQuery['type'],
        page: 1,
        limit: 50,
      });
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  }, [accessToken, q, type]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell
      title="Patients"
      action={
        <Link href="/patients/new" className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white">
          Register patient
        </Link>
      }
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          placeholder="Search name, phone, patient ID…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[240px] flex-1 rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          <option value="OUTPATIENT">Outpatient</option>
          <option value="INPATIENT">Inpatient</option>
        </select>
        <button type="button" onClick={() => void load()} className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">
          Search
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <p className="mb-2 text-sm text-slate-500">{total} patient{total !== 1 ? 's' : ''}</p>

      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Patient ID</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Gender</th>
              <th className="px-4 py-3">Age</th>
              <th className="px-4 py-3">Type</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No patients found</td></tr>
            ) : (
              items.map((p) => (
                <tr key={p.id} className="border-t border-[var(--border)] hover:bg-slate-50 dark:hover:bg-slate-900">
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link href={`/patients/${p.id}`} className="text-[var(--primary)] hover:underline">{p.patientNumber}</Link>
                  </td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3">{p.phone}</td>
                  <td className="px-4 py-3">{p.gender}</td>
                  <td className="px-4 py-3">{p.age ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_COLORS[p.type] ?? ''}`}>{p.type}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
