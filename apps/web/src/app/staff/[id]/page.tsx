'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import {
  activateStaff,
  deactivateStaff,
  deleteStaff,
  fetchStaff,
  fetchStaffActivity,
  type StaffActivity,
} from '@/lib/staff-api';
import type { StaffMember } from '@delta-hms/shared';

export default function StaffDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [staff, setStaff] = useState<StaffMember | null>(null);
  const [activity, setActivity] = useState<StaffActivity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const [member, act] = await Promise.all([
        fetchStaff(accessToken, id),
        fetchStaffActivity(accessToken, id),
      ]);
      setStaff(member);
      setActivity(act);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load staff');
    }
  }, [accessToken, id]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  async function runAction(action: 'activate' | 'deactivate' | 'delete') {
    if (!accessToken) return;
    if (action === 'delete' && !confirm('Soft-delete this staff member?')) return;
    setActionLoading(true);
    setError(null);
    try {
      if (action === 'activate') await activateStaff(accessToken, id);
      else if (action === 'deactivate') await deactivateStaff(accessToken, id);
      else {
        await deleteStaff(accessToken, id);
        router.push('/staff');
        return;
      }
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Action failed');
    } finally {
      setActionLoading(false);
    }
  }

  if (isLoading || !accessToken) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  if (!staff && !error) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell
      title={staff?.name ?? 'Staff'}
      action={
        <Link href="/staff" className="text-sm text-[var(--primary)] hover:underline">
          ← Back to list
        </Link>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {staff && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-[var(--border)] p-6">
            <h2 className="font-semibold">Profile</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Email</dt>
                <dd>{staff.email}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Status</dt>
                <dd>{staff.status}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Roles</dt>
                <dd>{staff.roles.map((r) => r.name).join(', ')}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Department</dt>
                <dd>{staff.department?.name ?? '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Phone</dt>
                <dd>{staff.phone ?? '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Employee ID</dt>
                <dd>{staff.employeeId ?? '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Must change password</dt>
                <dd>{staff.mustChangePassword ? 'Yes' : 'No'}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-2">
              {staff.status !== 'ACTIVE' && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => void runAction('activate')}
                  className="rounded-lg bg-green-600 px-3 py-1.5 text-sm text-white"
                >
                  Activate
                </button>
              )}
              {staff.status === 'ACTIVE' && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => void runAction('deactivate')}
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm text-white"
                >
                  Deactivate
                </button>
              )}
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => void runAction('delete')}
                className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700"
              >
                Delete
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-[var(--border)] p-6">
            <h2 className="font-semibold">Activity</h2>
            {activity && (
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Last login</dt>
                  <dd>
                    {activity.lastLoginAt
                      ? new Date(activity.lastLoginAt).toLocaleString()
                      : '—'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Active sessions</dt>
                  <dd>{activity.activeSessions}</dd>
                </div>
              </dl>
            )}
            {activity && activity.recentSessions.length > 0 && (
              <ul className="mt-4 space-y-2 text-xs text-slate-500">
                {activity.recentSessions.map((s) => (
                  <li key={s.id} className="rounded border border-[var(--border)] p-2">
                    {s.userAgent ?? 'Unknown device'} — {new Date(s.createdAt).toLocaleString()}
                    {s.revokedAt && ' (revoked)'}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
