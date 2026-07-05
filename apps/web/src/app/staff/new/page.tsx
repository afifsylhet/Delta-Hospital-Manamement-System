'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { createStaffSchema, type CreateStaffInput } from '@delta-hms/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { createStaff, fetchDepartments, fetchRoles, type DepartmentOption, type RoleOption } from '@/lib/staff-api';

export default function NewStaffPage() {
  const router = useRouter();
  const { accessToken, isLoading } = useRequireAuth();
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateStaffInput>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: { temporaryPassword: 'TempPass1!' },
  });

  useEffect(() => {
    if (!accessToken) return;
    void Promise.all([fetchRoles(accessToken), fetchDepartments(accessToken)]).then(
      ([r, d]) => {
        setRoles(r);
        setDepartments(d);
      },
    );
  }, [accessToken]);

  const onSubmit = handleSubmit(async (data) => {
    if (!accessToken) return;
    setError(null);
    try {
      const staff = await createStaff(accessToken, { ...data, roleIds: selectedRoles });
      router.push(`/staff/${staff.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to create staff');
    }
  });

  function toggleRole(roleId: string) {
    setSelectedRoles((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId],
    );
  }

  if (isLoading || !accessToken) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell title="Add Staff Member">
      <form onSubmit={onSubmit} className="max-w-xl space-y-4">
        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">First name</label>
            <input {...register('firstName')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
            {errors.firstName && <p className="text-sm text-red-600">{errors.firstName.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">Last name</label>
            <input {...register('lastName')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
            {errors.lastName && <p className="text-sm text-red-600">{errors.lastName.message}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Email</label>
          <input type="email" {...register('email')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
          {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium">Phone</label>
          <input {...register('phone')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium">Employee ID</label>
          <input {...register('employeeId')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium">Gender</label>
          <select {...register('gender')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
            <option value="">—</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium">Department</label>
          <select {...register('departmentId')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2">
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium">Roles *</label>
          <div className="mt-2 space-y-2">
            {roles.map((role) => (
              <label key={role.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedRoles.includes(role.id)}
                  onChange={() => toggleRole(role.id)}
                />
                {role.name} ({role.code})
              </label>
            ))}
          </div>
          {selectedRoles.length === 0 && (
            <p className="mt-1 text-sm text-red-600">Select at least one role</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium">Temporary password</label>
          <input type="text" {...register('temporaryPassword')} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" />
          {errors.temporaryPassword && (
            <p className="text-sm text-red-600">{errors.temporaryPassword.message}</p>
          )}
          <p className="mt-1 text-xs text-slate-500">Staff must change password on first login. Welcome OTP sent via email stub.</p>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting || selectedRoles.length === 0}
            className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {isSubmitting ? 'Creating…' : 'Create staff'}
          </button>
          <Link href="/staff" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">
            Cancel
          </Link>
        </div>
      </form>
    </DashboardShell>
  );
}
