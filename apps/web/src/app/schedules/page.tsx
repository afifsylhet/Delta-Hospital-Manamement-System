'use client';

import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchSchedules } from '@/lib/schedules-api';
import type { ScheduleEntry } from '@/lib/schedules-api';

export default function SchedulesPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<ScheduleEntry[]>([]);
  const [shiftTemplates, setShiftTemplates] = useState<{ code: string; name: string }[]>([]);
  const [range, setRange] = useState({ startDate: '', endDate: '' });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchSchedules(accessToken);
      setItems(data.items);
      setShiftTemplates(data.shiftTemplates);
      setRange({ startDate: data.startDate, endDate: data.endDate });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load schedules');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell title="Staff schedules">
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {range.startDate && (
        <p className="mb-4 text-sm text-slate-500">
          Week: {range.startDate} — {range.endDate}
        </p>
      )}
      {shiftTemplates.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {shiftTemplates.map((t) => (
            <span key={t.code} className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs">
              {t.name}
            </span>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3">Shift</th>
              <th className="px-4 py-3">Department</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No schedules this week</td></tr>
            ) : (
              items.map((s) => (
                <tr key={s.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3">{s.date}</td>
                  <td className="px-4 py-3">{s.user?.name ?? s.userId}</td>
                  <td className="px-4 py-3">{s.shiftTemplate?.name ?? '—'}</td>
                  <td className="px-4 py-3">{s.department?.name ?? '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
