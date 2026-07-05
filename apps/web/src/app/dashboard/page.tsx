'use client';

import { DashboardShell } from '@/components/dashboard-shell';
import { useRequireAuth } from '@/lib/auth-context';

export default function DashboardPage() {
  const { user, isLoading } = useRequireAuth();

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        Loading…
      </div>
    );
  }

  return (
    <DashboardShell title="Dashboard">
      <p className="text-slate-600">
        Signed in as <strong>{user.email}</strong>
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {['Revenue', 'Expenses', 'Receivables', 'Profit Balance'].map((kpi) => (
          <div key={kpi} className="rounded-xl border border-[var(--border)] p-4">
            <p className="text-sm text-slate-500">{kpi}</p>
            <p className="mt-1 text-2xl font-bold">—</p>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
