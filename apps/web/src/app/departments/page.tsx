'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchDepartments } from '@/lib/departments-api';
import type { Department } from '@delta-hms/shared';

export default function DepartmentsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<Department[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDepartments(accessToken, { q: q || undefined });
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  }, [accessToken, q]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell
      title="Departments"
      action={
        <Link
          href="/departments/new"
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white"
        >
          Add department
        </Link>
      }
    >
      <div className="mb-4 flex gap-3">
        <input
          type="search"
          placeholder="Search name or code…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[240px] flex-1 rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm"
        >
          Search
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Head</th>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Loading…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No departments found
                </td>
              </tr>
            ) : (
              items.map((dept) => (
                <tr
                  key={dept.id}
                  className="border-t border-[var(--border)] hover:bg-slate-50 dark:hover:bg-slate-900"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/departments/${dept.id}`}
                      className="font-medium text-[var(--primary)] hover:underline"
                    >
                      {dept.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{dept.code}</td>
                  <td className="px-4 py-3">{dept.headUser?.name ?? '—'}</td>
                  <td className="px-4 py-3">{dept.staffCount}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        dept.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {dept.isActive ? 'Active' : 'Inactive'}
                    </span>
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
