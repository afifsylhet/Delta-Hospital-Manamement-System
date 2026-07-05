'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { updateDepartmentSchema, type UpdateDepartmentInput } from '@delta-hms/shared';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/dashboard-shell';
import {
  deleteDepartment,
  fetchDepartment,
  updateDepartment,
} from '@/lib/departments-api';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchStaffList } from '@/lib/staff-api';
import type { Department, StaffMember } from '@delta-hms/shared';

export default function DepartmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [dept, setDept] = useState<Department | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateDepartmentInput>({
    resolver: zodResolver(updateDepartmentSchema),
  });

  const load = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    const [d, staffRes] = await Promise.all([
      fetchDepartment(accessToken, id),
      fetchStaffList(accessToken, { page: 1, limit: 100, status: 'ACTIVE' }),
    ]);
    setDept(d);
    setStaff(staffRes.items);
    reset({
      name: d.name,
      code: d.code,
      description: d.description ?? '',
      headUserId: d.headUserId ?? '',
      isActive: d.isActive,
    });
  }, [accessToken, id, reset]);

  useEffect(() => {
    if (!isLoading && accessToken) {
      void load().catch((err) => {
        setError(err instanceof ApiRequestError ? err.message : 'Failed to load department');
      });
    }
  }, [isLoading, accessToken, load]);

  const onSubmit = handleSubmit(async (data) => {
    if (!accessToken) return;
    setError(null);
    setSuccess(null);
    try {
      const updated = await updateDepartment(accessToken, id, {
        ...data,
        description: data.description || null,
        headUserId: data.headUserId || null,
      });
      setDept(updated);
      setSuccess('Department saved.');
      reset(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to save');
    }
  });

  async function handleDelete() {
    if (!accessToken || !confirm('Delete this department?')) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteDepartment(accessToken, id);
      router.push('/departments');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to delete');
      setDeleting(false);
    }
  }

  if (isLoading || !accessToken) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell
      title={dept?.name ?? 'Department'}
      action={
        <Link href="/departments" className="text-sm text-[var(--primary)] hover:underline">
          ← Back to list
        </Link>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {success && <p className="mb-4 text-sm text-green-700">{success}</p>}

      {dept && (
        <form onSubmit={onSubmit} className="max-w-xl space-y-4">
          <div>
            <label className="block text-sm font-medium">Name *</label>
            <input {...register('name')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
            {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium">Code *</label>
            <input {...register('code')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 uppercase" />
            {errors.code && <p className="text-sm text-red-600">{errors.code.message}</p>}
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

          <p className="text-sm text-slate-500">{dept.staffCount} staff assigned</p>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting || !isDirty}
              className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {isSubmitting ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              disabled={deleting || dept.staffCount > 0}
              onClick={() => void handleDelete()}
              className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700 disabled:opacity-50"
              title={dept.staffCount > 0 ? 'Reassign staff before deleting' : undefined}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
