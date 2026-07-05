'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { createPatientSchema, type CreatePatientInput } from '@delta-hms/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { createPatient } from '@/lib/patients-api';

export default function NewPatientPage() {
  const router = useRouter();
  const { accessToken, isLoading } = useRequireAuth();
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreatePatientInput>({
    resolver: zodResolver(createPatientSchema),
    defaultValues: { type: 'OUTPATIENT', allergies: [], chronicConditions: [] },
  });

  const onSubmit = handleSubmit(async (data) => {
    if (!accessToken) return;
    setError(null);
    setWarning(null);
    try {
      const patient = await createPatient(accessToken, {
        ...data,
        address: data.address || null,
        emergencyContactName: data.emergencyContactName || null,
        emergencyContactPhone: data.emergencyContactPhone || null,
        emergencyContactRelation: data.emergencyContactRelation || null,
        idProofType: data.idProofType || null,
        idProofNumber: data.idProofNumber || null,
        bloodGroup: data.bloodGroup || null,
        dateOfBirth: data.dateOfBirth || null,
        age: data.age ?? null,
      });
      router.push(`/patients/${patient.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to register patient');
    }
  });

  if (isLoading || !accessToken) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell
      title="Register Patient"
      action={<Link href="/patients" className="text-sm text-[var(--primary)] hover:underline">← Back</Link>}
    >
      <form onSubmit={onSubmit} className="max-w-xl space-y-4">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {warning && <p className="text-sm text-amber-700">{warning}</p>}

        <div>
          <label className="block text-sm font-medium">Full name *</label>
          <input {...register('name')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
          {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Phone *</label>
            <input {...register('phone')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
            {errors.phone && <p className="text-sm text-red-600">{errors.phone.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">Gender *</label>
            <select {...register('gender')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Date of birth</label>
            <input type="date" {...register('dateOfBirth')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
            {errors.dateOfBirth && <p className="text-sm text-red-600">{errors.dateOfBirth.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">Age (if DOB unknown)</label>
            <input type="number" {...register('age', { valueAsNumber: true })} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Blood group</label>
            <select {...register('bloodGroup')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
              <option value="">— Unknown —</option>
              {['A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE'].map((bg) => (
                <option key={bg} value={bg}>{bg.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Patient type</label>
            <select {...register('type')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
              <option value="OUTPATIENT">Outpatient</option>
              <option value="INPATIENT">Inpatient</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Address</label>
          <textarea {...register('address')} rows={2} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
        </div>

        <fieldset className="rounded-lg border border-[var(--border)] p-4">
          <legend className="px-1 text-sm font-medium">Emergency contact</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <input {...register('emergencyContactName')} placeholder="Name" className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm" />
            <input {...register('emergencyContactPhone')} placeholder="Phone" className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm" />
            <input {...register('emergencyContactRelation')} placeholder="Relation" className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm" />
          </div>
        </fieldset>

        <fieldset className="rounded-lg border border-[var(--border)] p-4">
          <legend className="px-1 text-sm font-medium">ID proof</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <input {...register('idProofType')} placeholder="Type (NID, Passport…)" className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm" />
            <input {...register('idProofNumber')} placeholder="Number" className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm" />
          </div>
        </fieldset>

        <button type="submit" disabled={isSubmitting} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
          {isSubmitting ? 'Registering…' : 'Register patient'}
        </button>
      </form>
    </DashboardShell>
  );
}
