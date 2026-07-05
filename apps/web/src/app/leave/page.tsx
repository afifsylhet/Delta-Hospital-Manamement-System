'use client';

import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { approveLeaveRequest, fetchLeaveBalances, fetchLeaveRequests } from '@/lib/leave-api';
import type { LeaveBalance, LeaveRequest } from '@/lib/leave-api';

export default function LeavePage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const [reqData, balData] = await Promise.all([
        fetchLeaveRequests(accessToken, { page: 1, limit: 50 }),
        fetchLeaveBalances(accessToken),
      ]);
      setRequests(reqData.items);
      setBalances(balData);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load leave data');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  async function handleApprove(id: string) {
    if (!accessToken) return;
    setApproving(id);
    try {
      await approveLeaveRequest(accessToken, id);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Approve failed');
    } finally {
      setApproving(null);
    }
  }

  return (
    <DashboardShell title="Leave management">
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {balances.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          {balances.map((b) => (
            <div key={b.id} className="rounded-xl border border-[var(--border)] p-4 text-sm">
              <p className="font-medium">{b.type}</p>
              <p className="text-slate-500">{b.remaining} / {b.total} days remaining</p>
            </div>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3">Days</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : requests.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No leave requests</td></tr>
            ) : (
              requests.map((r) => (
                <tr key={r.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3">{r.user?.name ?? '—'}</td>
                  <td className="px-4 py-3">{r.type}</td>
                  <td className="px-4 py-3">{r.startDate} – {r.endDate}</td>
                  <td className="px-4 py-3">{r.days}</td>
                  <td className="px-4 py-3">{r.status}</td>
                  <td className="px-4 py-3">
                    {r.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={approving === r.id}
                        onClick={() => void handleApprove(r.id)}
                        className="text-sm text-[var(--primary)] hover:underline disabled:opacity-50"
                      >
                        Approve
                      </button>
                    )}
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
