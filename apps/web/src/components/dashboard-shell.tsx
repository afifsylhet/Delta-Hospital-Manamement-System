'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth-context';

const navSections: {
  title: string;
  items: { label: string; href: string; disabled?: boolean }[];
}[] = [
  {
    title: 'Clinical',
    items: [
      { label: 'Patients', href: '/patients' },
      { label: 'Doctors', href: '/doctors' },
      { label: 'Encounters', href: '/encounters' },
      { label: 'Prescriptions', href: '/prescriptions' },
      { label: 'Lab', href: '/lab/orders' },
      { label: 'Radiology', href: '/radiology/orders' },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Pharmacy', href: '/pharmacy/medicines' },
      { label: 'Admissions', href: '/admissions' },
      { label: 'Beds', href: '/beds' },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Categories', href: '/categories' },
      { label: 'Invoices', href: '/invoices' },
      { label: 'Outstanding', href: '/payments/outstanding' },
      { label: 'Insurance', href: '/insurance-claims' },
      { label: 'Expenses', href: '/expenses' },
      { label: 'Accounting', href: '/accounting' },
      { label: 'Profit', href: '/profit' },
    ],
  },
  {
    title: 'Insight',
    items: [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Reports', href: '/reports' },
      { label: 'Search', href: '/search' },
      { label: 'Import', href: '/import' },
    ],
  },
  {
    title: 'Production',
    items: [
      { label: 'Files', href: '/files' },
      { label: 'System health', href: '/settings/system' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Departments', href: '/departments' },
      { label: 'Staff', href: '/staff' },
      { label: 'Schedules', href: '/schedules' },
      { label: 'Leave', href: '/leave' },
      { label: 'Notifications', href: '/notifications' },
      { label: 'Audit log', href: '/audit-logs' },
      { label: 'Settings', href: '/settings' },
    ],
  },
];

export function DashboardShell({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 border-r border-[var(--border)] bg-[var(--muted)] p-4">
        <h2 className="text-lg font-bold">DELTA HMS</h2>
        {user && (
          <>
            <p className="text-xs text-slate-500">{user.name}</p>
            <p className="text-xs text-slate-400">{user.roles.join(', ')}</p>
          </>
        )}
        <nav className="mt-6 space-y-6">
          {navSections.map((section) => (
            <div key={section.title}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {section.title}
              </p>
              <ul className="space-y-1">
                {section.items.map((item) => (
                  <li key={item.href}>
                    {item.disabled ? (
                      <span className="block rounded px-2 py-1.5 text-sm text-slate-400">
                        {item.label}
                      </span>
                    ) : (
                      <Link
                        href={item.href}
                        className={`block rounded px-2 py-1.5 text-sm ${
                          pathname === item.href || pathname.startsWith(`${item.href}/`)
                            ? 'bg-teal-100 font-medium text-teal-900 dark:bg-teal-950 dark:text-teal-100'
                            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400'
                        }`}
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => void logout().then(() => { window.location.href = '/login'; })}
          className="mt-8 w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        >
          Sign out
        </button>
      </aside>

      <main className="flex-1 p-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">{title}</h1>
          {action}
        </div>
        {children}
      </main>
    </div>
  );
}
