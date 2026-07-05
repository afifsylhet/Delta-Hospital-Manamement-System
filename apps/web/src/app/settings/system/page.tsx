'use client';

import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchBackupStatus, fetchHealth, triggerBackup } from '@/lib/system-api';
import type { BackupStatus, SystemHealthData } from '@delta-hms/shared';

export default function SystemSettingsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [health, setHealth] = useState<SystemHealthData | null>(null);
  const [backup, setBackup] = useState<BackupStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [triggering, setTriggering] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [healthData, backupData] = await Promise.all([
        fetchHealth(accessToken),
        fetchBackupStatus(accessToken),
      ]);
      setHealth(healthData);
      setBackup(backupData);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load system status');
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  async function handleTriggerBackup() {
    if (!accessToken) return;
    setTriggering(true);
    setMessage(null);
    try {
      const result = await triggerBackup(accessToken);
      setMessage(result.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Backup trigger failed');
    } finally {
      setTriggering(false);
    }
  }

  function statusColor(status: string) {
    if (status === 'healthy' || status === 'up' || status === 'COMPLETED') return 'text-green-700';
    if (status === 'degraded' || status === 'PENDING' || status === 'RUNNING') return 'text-amber-700';
    return 'text-red-700';
  }

  return (
    <DashboardShell
      title="System health"
      action={
        <button
          type="button"
          disabled={triggering}
          onClick={() => void handleTriggerBackup()}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-900"
        >
          {triggering ? 'Triggering…' : 'Trigger backup'}
        </button>
      }
    >
      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
      )}
      {message && (
        <p className="mb-4 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2 text-sm text-teal-800">{message}</p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-[var(--border)] p-4">
          <h2 className="font-semibold">API health</h2>
          {health ? (
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt>Status</dt>
                <dd className={statusColor(health.status)}>{health.status}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Version</dt>
                <dd>{health.version}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Database</dt>
                <dd className={statusColor(health.services.database)}>{health.services.database}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Storage</dt>
                <dd className={statusColor(health.services.storage)}>{health.services.storage}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Scheduler</dt>
                <dd className={statusColor(health.services.scheduler)}>{health.services.scheduler}</dd>
              </div>
              {health.details && (
                <>
                  <div className="flex justify-between">
                    <dt>Pending jobs</dt>
                    <dd>{health.details.pendingJobs}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Failed jobs (24h)</dt>
                    <dd>{health.details.failedJobs}</dd>
                  </div>
                </>
              )}
            </dl>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Loading…</p>
          )}
        </section>

        <section className="rounded-xl border border-[var(--border)] p-4">
          <h2 className="font-semibold">Backup status</h2>
          {backup ? (
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt>Provider</dt>
                <dd>{backup.provider}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Last backup</dt>
                <dd>{backup.lastBackupAt ? new Date(backup.lastBackupAt).toLocaleString() : 'Never'}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Status</dt>
                <dd className={statusColor(backup.lastBackupStatus ?? 'unknown')}>
                  {backup.lastBackupStatus ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Next scheduled</dt>
                <dd>{new Date(backup.nextScheduledAt!).toLocaleString()}</dd>
              </div>
              {backup.lastBackupError && (
                <div>
                  <dt className="text-red-700">Last error</dt>
                  <dd className="mt-1 text-red-600">{backup.lastBackupError}</dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Loading…</p>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
