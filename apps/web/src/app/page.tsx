import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">DELTA HMS</h1>
        <p className="mt-2 text-lg text-slate-600 dark:text-slate-400">
          Hospital Management System
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)] p-6 text-center">
        <p className="text-sm font-medium">Phase 1 — Foundation</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Auth, Staff, Roles, Settings, Departments
        </p>
      </div>

      <div className="flex gap-4">
        <Link
          href="/login"
          className="rounded-lg bg-[var(--primary)] px-6 py-2.5 text-sm font-medium text-[var(--primary-foreground)]"
        >
          Sign in
        </Link>
        <Link
          href="/dashboard"
          className="rounded-lg border border-[var(--border)] px-6 py-2.5 text-sm font-medium"
        >
          Dashboard
        </Link>
      </div>
    </main>
  );
}
