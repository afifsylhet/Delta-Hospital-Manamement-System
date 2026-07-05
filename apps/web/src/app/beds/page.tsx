'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchBeds, fetchOccupancy, fetchWards } from '@/lib/admissions-api';
import type { Bed, OccupancySummary, Ward } from '@/lib/admissions-api';

const statusColor: Record<string, string> = {
  AVAILABLE: 'text-green-600',
  OCCUPIED: 'text-red-600',
  MAINTENANCE: 'text-amber-600',
  RESERVED: 'text-blue-600',
};

export default function BedsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [beds, setBeds] = useState<Bed[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [occupancy, setOccupancy] = useState<OccupancySummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const [bedData, wardData, occ] = await Promise.all([
        fetchBeds(accessToken),
        fetchWards(accessToken),
        fetchOccupancy(accessToken),
      ]);
      setBeds(bedData);
      setWards(wardData);
      setOccupancy(occ);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load beds');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell
      title="Bed management"
      action={
        <Link href="/admissions" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">
          Admissions
        </Link>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {occupancy && (
        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--border)] p-4">
            <p className="text-xs text-slate-500">Total beds</p>
            <p className="text-2xl font-bold">{occupancy.totalBeds}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] p-4">
            <p className="text-xs text-slate-500">Occupied</p>
            <p className="text-2xl font-bold text-red-600">{occupancy.occupied}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] p-4">
            <p className="text-xs text-slate-500">Available</p>
            <p className="text-2xl font-bold text-green-600">{occupancy.available}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] p-4">
            <p className="text-xs text-slate-500">Occupancy rate</p>
            <p className="text-2xl font-bold">{occupancy.occupancyRate}%</p>
          </div>
        </div>
      )}
      {wards.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-3">
          {wards.map((w) => (
            <div key={w.id} className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm">
              <span className="font-medium">{w.name}</span>
              <span className="ml-2 text-slate-500">{w.availableCount}/{w.bedCount} free</span>
            </div>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Ward</th>
              <th className="px-4 py-3">Bed</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Daily rate</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : beds.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No beds</td></tr>
            ) : (
              beds.map((b) => (
                <tr key={b.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3">{b.ward.name}</td>
                  <td className="px-4 py-3 font-medium">{b.bedNumber}</td>
                  <td className="px-4 py-3">{b.type ?? '—'}</td>
                  <td className={`px-4 py-3 font-medium ${statusColor[b.status] ?? ''}`}>{b.status}</td>
                  <td className="px-4 py-3">৳{b.dailyRate.toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
