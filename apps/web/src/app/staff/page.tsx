'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchStaffList } from '@/lib/staff-api';
import type { StaffListQuery, StaffMember } from '@delta-hms/shared';

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-800',
  INACTIVE: 'bg-slate-100 text-slate-600',
  LOCKED: 'bg-red-100 text-red-800',
  PENDING_VERIFICATION: 'bg-amber-100 text-amber-800',
};

export default function StaffListPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<StaffMember[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchStaffList(accessToken, {
        q: q || undefined,
        status: (status || undefined) as StaffListQuery['status'],
        page: 1,
        limit: 50,
      });
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load staff');
    } finally {
      setLoading(false);
    }
  }, [accessToken, q, status]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  if (isLoading || !accessToken) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell
      title="Staff Management"
      action={
        <Link
          href="/staff/new"
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white"
        >
          Add staff
        </Link>
      }
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          placeholder="Search name, email, employee ID…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[240px] flex-1 rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="PENDING_VERIFICATION">Pending verification</option>
          <option value="LOCKED">Locked</option>
        </select>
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
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Roles</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last login</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No staff found
                </td>
              </tr>
            ) : (
              items.map((member) => (
                <tr key={member.id} className="border-t border-[var(--border)] hover:bg-slate-50 dark:hover:bg-slate-900">
                  <td className="px-4 py-3">
                    <Link href={`/staff/${member.id}`} className="font-medium text-[var(--primary)] hover:underline">
                      {member.name}
                    </Link>
                    {member.employeeId && (
                      <p className="text-xs text-slate-400">{member.employeeId}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">{member.email}</td>
                  <td className="px-4 py-3">{member.roles.map((r) => r.name).join(', ')}</td>
                  <td className="px-4 py-3">{member.department?.name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[member.status] ?? ''}`}>
                      {member.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {member.lastLoginAt ? new Date(member.lastLoginAt).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-slate-500">{total} staff member{total !== 1 ? 's' : ''}</p>
    </DashboardShell>
  );
}
