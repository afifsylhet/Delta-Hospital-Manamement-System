'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { createEncounterSchema, type CreateEncounterInput } from '@delta-hms/shared';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchActiveDoctors } from '@/lib/doctors-api';
import { fetchDepartmentOptions } from '@/lib/departments-api';
import { createEncounter } from '@/lib/encounters-api';
import { searchPatients } from '@/lib/patients-api';
import type { Doctor } from '@delta-hms/shared';
import type { DepartmentOption } from '@/lib/departments-api';

function NewEncounterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetPatientId = searchParams.get('patientId') ?? '';
  const { accessToken } = useRequireAuth();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [patientQuery, setPatientQuery] = useState('');
  const [patientOptions, setPatientOptions] = useState<{ id: string; patientNumber: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<CreateEncounterInput>({
    resolver: zodResolver(createEncounterSchema),
    defaultValues: { patientId: presetPatientId, type: 'OPD' },
  });

  const patientId = watch('patientId');

  useEffect(() => {
    if (!accessToken) return;
    void Promise.all([fetchActiveDoctors(accessToken), fetchDepartmentOptions(accessToken)]).then(([d, dept]) => {
      setDoctors(d.items);
      setDepartments(dept);
    });
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken || patientQuery.length < 2) return;
    const t = setTimeout(() => {
      void searchPatients(accessToken, patientQuery).then(setPatientOptions);
    }, 300);
    return () => clearTimeout(t);
  }, [accessToken, patientQuery]);

  const onSubmit = handleSubmit(async (data) => {
    if (!accessToken) return;
    setError(null);
    try {
      const enc = await createEncounter(accessToken, data);
      router.push(`/encounters/${enc.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to create encounter');
    }
  });

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-4">
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div>
        <label className="block text-sm font-medium">Patient *</label>
        <input
          type="search"
          placeholder="Search patient…"
          value={patientQuery}
          onChange={(e) => setPatientQuery(e.target.value)}
          className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2"
        />
        {patientOptions.length > 0 && (
          <ul className="mt-1 max-h-40 overflow-auto rounded-lg border border-[var(--border)]">
            {patientOptions.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                  onClick={() => { setValue('patientId', p.id); setPatientQuery(`${p.patientNumber} — ${p.name}`); setPatientOptions([]); }}
                >
                  {p.patientNumber} — {p.name}
                </button>
              </li>
            ))}
          </ul>
        )}
        <input type="hidden" {...register('patientId')} />
        {errors.patientId && <p className="text-sm text-red-600">{errors.patientId.message}</p>}
        {patientId && <p className="mt-1 text-xs text-slate-500">Selected: {patientId}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium">Doctor *</label>
        <select {...register('doctorId')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
          <option value="">Select doctor</option>
          {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        {errors.doctorId && <p className="text-sm text-red-600">{errors.doctorId.message}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium">Department *</label>
        <select {...register('departmentId')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
          <option value="">Select department</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        {errors.departmentId && <p className="text-sm text-red-600">{errors.departmentId.message}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium">Type</label>
        <select {...register('type')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
          <option value="OPD">OPD</option>
          <option value="IPD">IPD</option>
          <option value="EMERGENCY">Emergency</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium">Chief complaint</label>
        <textarea {...register('chiefComplaint')} rows={3} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
      </div>

      <button type="submit" disabled={isSubmitting} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-60">
        {isSubmitting ? 'Creating…' : 'Start encounter'}
      </button>
    </form>
  );
}

export default function NewEncounterPage() {
  const { isLoading, accessToken } = useRequireAuth();
  if (isLoading || !accessToken) return <div className="flex min-h-screen items-center justify-center">Loading…</div>;

  return (
    <DashboardShell title="New Encounter" action={<Link href="/encounters" className="text-sm text-[var(--primary)] hover:underline">← Back</Link>}>
      <Suspense fallback={<p>Loading…</p>}>
        <NewEncounterForm />
      </Suspense>
    </DashboardShell>
  );
}
