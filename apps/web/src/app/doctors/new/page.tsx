'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { createDoctorSchema, type CreateDoctorInput } from '@delta-hms/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { createDoctor } from '@/lib/doctors-api';
import { fetchDepartmentOptions } from '@/lib/departments-api';
import type { DepartmentOption } from '@/lib/departments-api';

export default function NewDoctorPage() {
  const router = useRouter();
  const { accessToken, isLoading } = useRequireAuth();
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CreateDoctorInput>({
    resolver: zodResolver(createDoctorSchema),
    defaultValues: { isActive: true, consultationFee: 0 },
  });

  useEffect(() => {
    if (accessToken) void fetchDepartmentOptions(accessToken).then(setDepartments);
  }, [accessToken]);

  const onSubmit = handleSubmit(async (data) => {
    if (!accessToken) return;
    setError(null);
    try {
      const doctor = await createDoctor(accessToken, data);
      router.push(`/doctors/${doctor.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to create doctor');
    }
  });

  if (isLoading || !accessToken) return <div className="flex min-h-screen items-center justify-center">Loading…</div>;

  return (
    <DashboardShell title="Add Doctor" action={<Link href="/doctors" className="text-sm text-[var(--primary)] hover:underline">← Back</Link>}>
      <form onSubmit={onSubmit} className="max-w-xl space-y-4">
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div>
          <label className="block text-sm font-medium">Name *</label>
          <input {...register('name')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
          {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Specialty</label>
            <input {...register('specialty')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">Registration #</label>
            <input {...register('registrationNumber')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium">Department</label>
          <select {...register('departmentId')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
            <option value="">— None —</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Consultation fee (BDT)</label>
          <input type="number" step="0.01" {...register('consultationFee', { valueAsNumber: true })} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('isActive')} /> Active</label>
        <button type="submit" disabled={isSubmitting} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-60">
          {isSubmitting ? 'Creating…' : 'Create doctor'}
        </button>
      </form>
    </DashboardShell>
  );
}
