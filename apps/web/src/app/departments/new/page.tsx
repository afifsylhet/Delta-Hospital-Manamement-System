'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { createDepartmentSchema, type CreateDepartmentInput } from '@delta-hms/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/dashboard-shell';
import { createDepartment } from '@/lib/departments-api';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchStaffList } from '@/lib/staff-api';
import type { StaffMember } from '@delta-hms/shared';

export default function NewDepartmentPage() {
  const router = useRouter();
  const { accessToken, isLoading } = useRequireAuth();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateDepartmentInput>({
    resolver: zodResolver(createDepartmentSchema),
    defaultValues: { isActive: true },
  });

  useEffect(() => {
    if (!accessToken) return;
    void fetchStaffList(accessToken, { page: 1, limit: 100, status: 'ACTIVE' }).then((r) =>
      setStaff(r.items),
    );
  }, [accessToken]);

  const onSubmit = handleSubmit(async (data) => {
    if (!accessToken) return;
    setError(null);
    try {
      const dept = await createDepartment(accessToken, {
        ...data,
        description: data.description || null,
        headUserId: data.headUserId || null,
      });
      router.push(`/departments/${dept.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to create department');
    }
  });

  if (isLoading || !accessToken) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell
      title="Add Department"
      action={
        <Link href="/departments" className="text-sm text-[var(--primary)] hover:underline">
          ← Back
        </Link>
      }
    >
      <form onSubmit={onSubmit} className="max-w-xl space-y-4">
        {error && <p className="text-sm text-red-600">{error}</p>}

        <div>
          <label className="block text-sm font-medium">Name *</label>
          <input {...register('name')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
          {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium">Code *</label>
          <input
            {...register('code')}
            placeholder="OPD"
            className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 uppercase"
          />
          {errors.code && <p className="text-sm text-red-600">{errors.code.message}</p>}
          <p className="mt-1 text-xs text-slate-500">Uppercase letters, numbers, underscores</p>
        </div>

        <div>
          <label className="block text-sm font-medium">Description</label>
          <textarea {...register('description')} rows={3} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium">Department head</label>
          <select {...register('headUserId')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
            <option value="">— None —</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.email})
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('isActive')} />
          Active
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {isSubmitting ? 'Creating…' : 'Create department'}
        </button>
      </form>
    </DashboardShell>
  );
}
