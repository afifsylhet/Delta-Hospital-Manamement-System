'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { fetchInsuranceClaim, updateInsuranceClaim } from '@/lib/insurance-api';
import type { InsuranceClaim } from '@/lib/insurance-api';

const STATUSES = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'PAID'] as const;

export default function InsuranceClaimDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [claim, setClaim] = useState<InsuranceClaim | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchInsuranceClaim(accessToken, id);
      setClaim(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load claim');
    } finally {
      setLoading(false);
    }
  }, [accessToken, id]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  async function handleStatusChange(status: string) {
    if (!accessToken) return;
    setSaving(true);
    setError(null);
    try {
      await updateInsuranceClaim(accessToken, id, { status: status as (typeof STATUSES)[number] });
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <DashboardShell title="Insurance claim">
        <p className="text-slate-500">Loading…</p>
      </DashboardShell>
    );
  }

  if (!claim) {
    return (
      <DashboardShell title="Insurance claim">
        <p className="text-red-600">{error ?? 'Not found'}</p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={`Claim ${claim.claimNumber}`}
      action={
        <Link href="/insurance-claims" className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm">
          Back
        </Link>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="mb-6 grid gap-4 text-sm md:grid-cols-3">
        <div><span className="text-slate-500">Patient</span><p className="font-medium">{claim.patient?.name}</p></div>
        <div><span className="text-slate-500">Provider</span><p className="font-medium">{claim.provider?.name}</p></div>
        <div><span className="text-slate-500">Invoice</span><p className="font-medium">{claim.invoice?.invoiceNumber}</p></div>
        <div><span className="text-slate-500">Claimed amount</span><p className="font-medium">৳{claim.claimedAmount.toLocaleString()}</p></div>
        <div><span className="text-slate-500">Approved</span><p className="font-medium">{claim.approvedAmount != null ? `৳${claim.approvedAmount.toLocaleString()}` : '—'}</p></div>
        <div><span className="text-slate-500">Status</span><p className="font-medium">{claim.status}</p></div>
      </div>
      <div className="rounded-xl border border-[var(--border)] p-4">
        <p className="mb-2 text-sm font-semibold">Update status</p>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              disabled={saving || claim.status === s}
              onClick={() => void handleStatusChange(s)}
              className={`rounded-lg border px-3 py-1.5 text-sm disabled:opacity-50 ${
                claim.status === s ? 'border-[var(--primary)] bg-teal-50' : 'border-[var(--border)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      {claim.notes && <p className="mt-4 text-sm text-slate-600">{claim.notes}</p>}
    </DashboardShell>
  );
}
