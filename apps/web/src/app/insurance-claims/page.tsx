'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchInsuranceClaims, fetchInsuranceProviders } from '@/lib/insurance-api';
import type { InsuranceClaim, InsuranceProvider } from '@/lib/insurance-api';

export default function InsuranceClaimsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [providers, setProviders] = useState<InsuranceProvider[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const [claimData, providerData] = await Promise.all([
        fetchInsuranceClaims(accessToken, { page: 1, limit: 50 }),
        fetchInsuranceProviders(accessToken),
      ]);
      setClaims(claimData.items);
      setProviders(providerData);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load insurance claims');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  return (
    <DashboardShell title="Insurance claims">
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {providers.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-slate-500">Providers</h2>
          <div className="flex flex-wrap gap-2">
            {providers.map((p) => (
              <span key={p.id} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm">
                {p.name} ({p.code})
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Claim #</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Provider</th>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Claimed</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            ) : claims.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No insurance claims</td></tr>
            ) : (
              claims.map((c) => (
                <tr key={c.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3">
                    <Link href={`/insurance-claims/${c.id}`} className="text-[var(--primary)] hover:underline">
                      {c.claimNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{c.patient?.name ?? '—'}</td>
                  <td className="px-4 py-3">{c.provider?.name ?? '—'}</td>
                  <td className="px-4 py-3">{c.invoice?.invoiceNumber ?? '—'}</td>
                  <td className="px-4 py-3">৳{c.claimedAmount.toLocaleString()}</td>
                  <td className="px-4 py-3">{c.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
