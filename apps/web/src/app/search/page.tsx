'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchQuickActions, searchGlobal } from '@/lib/search-api';
import type { QuickAction, SearchResult } from '@/lib/search-api';

export default function SearchPage() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';
  const { accessToken, isLoading } = useRequireAuth();
  const [q, setQ] = useState(initialQ);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [actions, setActions] = useState<QuickAction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const runSearch = useCallback(async (query: string) => {
    if (!accessToken || query.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await searchGlobal(accessToken, { q: query.trim(), limit: 20 });
      setResults(data.results);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) {
      void fetchQuickActions(accessToken).then(setActions).catch(() => {});
      if (initialQ) void runSearch(initialQ);
    }
  }, [isLoading, accessToken, initialQ, runSearch]);

  return (
    <DashboardShell title="Search">
      <form
        className="mb-6 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(q);
        }}
      >
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search patients, invoices, doctors, medicines…"
          className="flex-1 rounded-lg border border-[var(--border)] px-4 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white">Search</button>
      </form>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {actions.length > 0 && results.length === 0 && !loading && (
        <div className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-slate-500">Quick actions</h2>
          <div className="flex flex-wrap gap-2">
            {actions.map((a) => (
              <Link key={a.href + a.label} href={a.href} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--muted)]">
                {a.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-slate-500">Searching…</p>
      ) : results.length > 0 ? (
        <ul className="space-y-2">
          {results.map((r) => (
            <li key={`${r.type}-${r.id}`}>
              <Link href={r.href} className="block rounded-xl border border-[var(--border)] p-4 hover:bg-[var(--muted)]">
                <p className="text-xs uppercase text-slate-500">{r.type}</p>
                <p className="font-medium">{r.title}</p>
                {r.subtitle && <p className="text-sm text-slate-500">{r.subtitle}</p>}
              </Link>
            </li>
          ))}
        </ul>
      ) : q.trim().length >= 2 ? (
        <p className="text-slate-500">No results for &ldquo;{q}&rdquo;</p>
      ) : null}
    </DashboardShell>
  );
}
