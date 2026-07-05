'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchDoctor } from '@/lib/doctors-api';
import type { Doctor } from '@delta-hms/shared';

export default function DoctorDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setDoctor(await fetchDoctor(accessToken, id));
  }, [accessToken, id]);

  useEffect(() => {
    if (!isLoading && accessToken) {
      void load().catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Failed to load'));
    }
  }, [isLoading, accessToken, load]);

  if (isLoading || !accessToken) return <div className="flex min-h-screen items-center justify-center">Loading…</div>;

  return (
    <DashboardShell
      title={doctor?.name ?? 'Doctor'}
      action={<Link href="/doctors" className="text-sm text-[var(--primary)] hover:underline">← Back</Link>}
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {doctor && (
        <dl className="max-w-md space-y-3 text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">Specialty</dt><dd>{doctor.specialty ?? '—'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Qualification</dt><dd>{doctor.qualification ?? '—'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Registration</dt><dd>{doctor.registrationNumber ?? '—'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Department</dt><dd>{doctor.department?.name ?? '—'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Consultation fee</dt><dd>৳{doctor.consultationFee}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Encounters</dt><dd>{doctor.encounterCount ?? 0}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd>{doctor.isActive ? 'Active' : 'Inactive'}</dd></div>
        </dl>
      )}
    </DashboardShell>
  );
}
