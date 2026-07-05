'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { updatePatientSchema, type UpdatePatientInput } from '@delta-hms/shared';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { deletePatient, fetchPatient, fetchPatientTimeline, updatePatient } from '@/lib/patients-api';
import type { Patient } from '@delta-hms/shared';

export default function PatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [timeline, setTimeline] = useState<Awaited<ReturnType<typeof fetchPatientTimeline>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [tab, setTab] = useState<'profile' | 'visits'>('profile');

  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm<UpdatePatientInput>({
    resolver: zodResolver(updatePatientSchema),
  });

  const load = useCallback(async () => {
    if (!accessToken) return;
    const [p, tl] = await Promise.all([fetchPatient(accessToken, id), fetchPatientTimeline(accessToken, id)]);
    setPatient(p);
    setTimeline(tl);
    reset({
      name: p.name,
      phone: p.phone,
      gender: p.gender,
      dateOfBirth: p.dateOfBirth ?? '',
      age: p.age ?? undefined,
      bloodGroup: p.bloodGroup ?? undefined,
      type: p.type,
      status: p.status,
      address: p.address ?? '',
      emergencyContactName: p.emergencyContactName ?? '',
      emergencyContactPhone: p.emergencyContactPhone ?? '',
      emergencyContactRelation: p.emergencyContactRelation ?? '',
      idProofType: p.idProofType ?? '',
      idProofNumber: p.idProofNumber ?? '',
    });
  }, [accessToken, id, reset]);

  useEffect(() => {
    if (!isLoading && accessToken) {
      void load().catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Failed to load'));
    }
  }, [isLoading, accessToken, load]);

  const onSubmit = handleSubmit(async (data) => {
    if (!accessToken) return;
    setError(null);
    setSuccess(null);
    try {
      const updated = await updatePatient(accessToken, id, data);
      setPatient(updated);
      setSuccess('Patient saved.');
      reset(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to save');
    }
  });

  async function handleArchive() {
    if (!accessToken || !confirm('Archive this patient?')) return;
    try {
      await deletePatient(accessToken, id);
      router.push('/patients');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to archive');
    }
  }

  if (isLoading || !accessToken) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell
      title={patient ? `${patient.name} (${patient.patientNumber})` : 'Patient'}
      action={
        <div className="flex gap-3">
          <Link href={`/encounters/new?patientId=${id}`} className="rounded-lg bg-[var(--primary)] px-3 py-1.5 text-sm text-white">
            New encounter
          </Link>
          <Link href="/patients" className="text-sm text-[var(--primary)] hover:underline">← Back</Link>
        </div>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {success && <p className="mb-4 text-sm text-green-700">{success}</p>}

      <div className="mb-6 flex gap-2 border-b border-[var(--border)]">
        {(['profile', 'visits'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm capitalize ${tab === t ? 'border-b-2 border-[var(--primary)] font-medium' : 'text-slate-500'}`}
          >
            {t === 'visits' ? 'Visit history' : t}
          </button>
        ))}
      </div>

      {tab === 'profile' && patient && (
        <form onSubmit={onSubmit} className="max-w-xl space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium">Name</label>
              <input {...register('name')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
              {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium">Phone</label>
              <input {...register('phone')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium">Gender</label>
              <select {...register('gender')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">DOB</label>
              <input type="date" {...register('dateOfBirth')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium">Age</label>
              <input type="number" {...register('age', { valueAsNumber: true })} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium">Type</label>
              <select {...register('type')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
                <option value="OUTPATIENT">Outpatient</option>
                <option value="INPATIENT">Inpatient</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Status</label>
              <select {...register('status')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
                <option value="ACTIVE">Active</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={isSubmitting || !isDirty} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-50">
              {isSubmitting ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={() => void handleArchive()} className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700">
              Archive
            </button>
          </div>
        </form>
      )}

      {tab === 'visits' && timeline && (
        <ul className="space-y-3">
          {timeline.encounters.length === 0 ? (
            <p className="text-sm text-slate-500">No encounters yet.</p>
          ) : (
            timeline.encounters.map((e) => (
              <li key={e.id} className="rounded-lg border border-[var(--border)] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{e.type} — {e.status}</p>
                    <p className="text-sm text-slate-500">{e.doctor.name} · {e.department.name}</p>
                    {e.chiefComplaint && <p className="mt-1 text-sm">{e.chiefComplaint}</p>}
                  </div>
                  <Link href={`/encounters/${e.id}`} className="text-sm text-[var(--primary)] hover:underline">View</Link>
                </div>
                <p className="mt-2 text-xs text-slate-400">{new Date(e.createdAt).toLocaleString()}</p>
              </li>
            ))
          )}
        </ul>
      )}
    </DashboardShell>
  );
}
