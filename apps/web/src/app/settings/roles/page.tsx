'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import {
  fetchRolePermissions,
  fetchRoles,
  updateRolePermissions,
  type RoleSummary,
} from '@/lib/roles-api';
import type { PermissionEntry } from '@delta-hms/shared';

function groupByModule(permissions: PermissionEntry[]) {
  const groups: Record<string, PermissionEntry[]> = {};
  for (const p of permissions) {
    if (!groups[p.module]) groups[p.module] = [];
    groups[p.module].push(p);
  }
  return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
}

export default function RolesSettingsPage() {
  const { accessToken, user, isLoading } = useRequireAuth();
  const [roles, setRoles] = useState<RoleSummary[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<PermissionEntry[]>([]);
  const [readOnly, setReadOnly] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canEdit = user?.roles.includes('ADMIN') || user?.permissions.includes('role.update');

  const loadRoles = useCallback(async () => {
    if (!accessToken) return;
    const data = await fetchRoles(accessToken);
    setRoles(data);
    if (!selectedRoleId && data.length > 0) {
      setSelectedRoleId(data[0].id);
    }
  }, [accessToken, selectedRoleId]);

  const loadPermissions = useCallback(
    async (roleId: string) => {
      if (!accessToken) return;
      setLoading(true);
      setError(null);
      setSuccess(null);
      try {
        const data = await fetchRolePermissions(accessToken, roleId);
        setPermissions(data.permissions);
        setReadOnly(data.readOnly);
        setDirty(false);
      } catch (err) {
        setError(err instanceof ApiRequestError ? err.message : 'Failed to load permissions');
      } finally {
        setLoading(false);
      }
    },
    [accessToken],
  );

  useEffect(() => {
    if (!isLoading && accessToken) {
      void loadRoles().catch((err) => {
        setError(err instanceof ApiRequestError ? err.message : 'Failed to load roles');
      });
    }
  }, [isLoading, accessToken, loadRoles]);

  useEffect(() => {
    if (selectedRoleId && accessToken) {
      void loadPermissions(selectedRoleId);
    }
  }, [selectedRoleId, accessToken, loadPermissions]);

  const grouped = useMemo(() => groupByModule(permissions), [permissions]);

  const selectedRole = roles.find((r) => r.id === selectedRoleId);

  function togglePermission(permissionId: string) {
    if (readOnly || !canEdit) return;
    setPermissions((prev) =>
      prev.map((p) => (p.id === permissionId ? { ...p, granted: !p.granted } : p)),
    );
    setDirty(true);
    setSuccess(null);
  }

  async function handleSave() {
    if (!accessToken || !selectedRoleId || readOnly || !canEdit) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const permissionIds = permissions.filter((p) => p.granted).map((p) => p.id);
      const data = await updateRolePermissions(accessToken, selectedRoleId, { permissionIds });
      setPermissions(data.permissions);
      setReadOnly(data.readOnly);
      setDirty(false);
      setSuccess('Permissions saved. Users must refresh their session to pick up changes.');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to save permissions');
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || !accessToken) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell title="Roles & Permissions">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-56">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Roles</p>
          <ul className="space-y-1">
            {roles.map((role) => (
              <li key={role.id}>
                <button
                  type="button"
                  onClick={() => setSelectedRoleId(role.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                    selectedRoleId === role.id
                      ? 'bg-teal-100 font-medium text-teal-900 dark:bg-teal-950 dark:text-teal-100'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400'
                  }`}
                >
                  {role.name}
                  <span className="block text-xs font-normal text-slate-400">{role.code}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="min-w-0 flex-1">
          {selectedRole && (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">{selectedRole.name}</h2>
                {selectedRole.description && (
                  <p className="text-sm text-slate-500">{selectedRole.description}</p>
                )}
                {readOnly && (
                  <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
                    Administrator has full access by design — permissions cannot be edited.
                  </p>
                )}
              </div>

              {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
              {success && <p className="mb-4 text-sm text-green-700">{success}</p>}

              {loading ? (
                <p className="text-slate-500">Loading permissions…</p>
              ) : (
                <div className="space-y-6">
                  {grouped.map(([module, perms]) => (
                    <div key={module} className="rounded-xl border border-[var(--border)] p-4">
                      <h3 className="mb-3 text-sm font-semibold capitalize">{module}</h3>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {perms.map((perm) => (
                          <label
                            key={perm.id}
                            className={`flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm ${
                              readOnly || !canEdit ? 'opacity-70' : 'cursor-pointer hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={perm.granted}
                              disabled={readOnly || !canEdit}
                              onChange={() => togglePermission(perm.id)}
                            />
                            <span>
                              <span className="font-medium capitalize">{perm.action}</span>
                              <span className="block text-xs text-slate-400">{perm.code}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {canEdit && !readOnly && (
                <div className="mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    disabled={!dirty || saving}
                    onClick={() => void handleSave()}
                    className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save permissions'}
                  </button>
                  {dirty && (
                    <span className="text-sm text-slate-500">Unsaved changes</span>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
