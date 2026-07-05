'use client';

import Link from 'next/link';
import { DashboardShell } from '@/components/dashboard-shell';
import { useRequireAuth } from '@/lib/auth-context';

const settingsLinks = [
  { label: 'Hospital Profile', href: '/settings/hospital', description: 'Name, contact, currency, billing defaults' },
  { label: 'Roles & Permissions', href: '/settings/roles', description: 'Configure RBAC matrix' },
  { label: 'System health', href: '/settings/system', description: 'API health, backups, scheduled jobs' },
];

export default function SettingsPage() {
  const { isLoading } = useRequireAuth();

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell title="Settings">
      <ul className="grid gap-4 sm:grid-cols-2">
        {settingsLinks.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="block rounded-xl border border-[var(--border)] p-4 hover:border-[var(--primary)] hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              <p className="font-medium text-[var(--primary)]">{item.label}</p>
              <p className="mt-1 text-sm text-slate-500">{item.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </DashboardShell>
  );
}
