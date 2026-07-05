'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchCategories } from '@/lib/categories-api';
import type { BillingCategory } from '@delta-hms/shared';

export default function CategoriesPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<BillingCategory[]>([]);
  const [filter, setFilter] = useState<'INCOME' | 'EXPENSE' | ''>('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    try {
      const data = await fetchCategories(accessToken, { type: filter || undefined });
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load categories');
    }
  }, [accessToken, filter]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell title="Billing Categories">
      <div className="mb-4 flex gap-3">
        <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm">
          <option value="">All types</option>
          <option value="INCOME">Income (invoice)</option>
          <option value="EXPENSE">Expense</option>
        </select>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Default price</th>
              <th className="px-4 py-3">Discount</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No categories</td></tr>
            ) : (
              items.map((c) => (
                <tr key={c.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3 font-mono text-xs">{c.code}</td>
                  <td className="px-4 py-3">{c.name}</td>
                  <td className="px-4 py-3">{c.type}</td>
                  <td className="px-4 py-3">৳{c.defaultPrice}</td>
                  <td className="px-4 py-3">{c.allowDiscount ? `Up to ${c.maxDiscount}%` : 'No'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-slate-500">
        Categories are seeded for Phase 2. Full CRUD UI ships with Phase 3 billing.
      </p>
    </DashboardShell>
  );
}
