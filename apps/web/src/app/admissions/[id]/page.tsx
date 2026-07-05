'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { dischargeAdmission, fetchAdmission } from '@/lib/admissions-api';
import type { Admission } from '@/lib/admissions-api';

export default function AdmissionDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [admission, setAdmission] = useState<Admission | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [discharging, setDischarging] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchAdmission(accessToken, id);
      setAdmission(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load admission');
    } finally {
      setLoading(false);
    }
  }, [accessToken, id]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  async function handleDischarge() {
    if (!accessToken || !admission) return;
    setDischarging(true);
    setError(null);
    try {
      await dischargeAdmission(accessToken, id, { dischargeNotes: 'Discharged from ward' });
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Discharge failed');
    } finally {
      setDischarging(false);
    }
  }

  if (loading) {
    return (
      <DashboardShell title="Admission">
        <p className="text-slate-500">Loading…</p>
      </DashboardShell>
    );
  }

  if (!admission) {
    return (
      <DashboardShell title="Admission">
        <p className="text-red-600">{error ?? 'Not found'}</p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={`Admission ${admission.admissionNumber}`}
      action={
        <div className="flex gap-2">
          <Link href="/admissions" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">Back</Link>
          {admission.status === 'ADMITTED' && (
            <button
              type="button"
              disabled={discharging}
              onClick={() => void handleDischarge()}
              className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {discharging ? 'Discharging…' : 'Discharge'}
            </button>
          )}
        </div>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="mb-6 grid gap-4 text-sm md:grid-cols-3">
        <div><span className="text-slate-500">Patient</span><p className="font-medium">{admission.patient?.name}</p></div>
        <div><span className="text-slate-500">Doctor</span><p className="font-medium">{admission.doctor?.name}</p></div>
        <div><span className="text-slate-500">Status</span><p className="font-medium">{admission.status}</p></div>
        <div><span className="text-slate-500">Ward / Bed</span><p className="font-medium">{admission.bed ? `${admission.bed.ward.name} / ${admission.bed.bedNumber}` : '—'}</p></div>
        <div><span className="text-slate-500">Admitted</span><p className="font-medium">{new Date(admission.admittedAt).toLocaleString()}</p></div>
        <div><span className="text-slate-500">Length of stay</span><p className="font-medium">{admission.lengthOfStayDays} days</p></div>
      </div>
      {admission.dischargeNotes && (
        <p className="text-sm text-slate-600">Discharge notes: {admission.dischargeNotes}</p>
      )}
    </DashboardShell>
  );
}
