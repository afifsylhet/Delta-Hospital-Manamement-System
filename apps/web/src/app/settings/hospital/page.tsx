'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { updateHospitalSettingsSchema, type UpdateHospitalSettingsInput } from '@delta-hms/shared';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import {
  fetchHospitalSettings,
  resolveAssetUrl,
  updateHospitalSettings,
  uploadHospitalLogo,
} from '@/lib/settings-api';

export default function HospitalSettingsPage() {
  const { accessToken, user, isLoading } = useRequireAuth();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const canEdit = user?.roles.includes('ADMIN') || user?.permissions.includes('settings.update');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateHospitalSettingsInput>({
    resolver: zodResolver(updateHospitalSettingsSchema),
  });

  const load = useCallback(async () => {
    if (!accessToken) return;
    const data = await fetchHospitalSettings(accessToken);
    reset({
      name: data.name,
      address: data.address ?? '',
      phone: data.phone ?? '',
      email: data.email ?? '',
      license: data.license ?? '',
      currency: data.currency,
      dateFormat: data.dateFormat as UpdateHospitalSettingsInput['dateFormat'],
      taxPercent: data.taxPercent,
      invoicePrefix: data.invoicePrefix,
      voucherPrefix: data.voucherPrefix,
    });
    setLogoUrl(resolveAssetUrl(data.logoUrl));
  }, [accessToken, reset]);

  useEffect(() => {
    if (!isLoading && accessToken) {
      void load().catch((err) => {
        setError(err instanceof ApiRequestError ? err.message : 'Failed to load settings');
      });
    }
  }, [isLoading, accessToken, load]);

  const onSubmit = handleSubmit(async (data) => {
    if (!accessToken || !canEdit) return;
    setError(null);
    setSuccess(null);
    try {
      const updated = await updateHospitalSettings(accessToken, {
        ...data,
        address: data.address || null,
        phone: data.phone || null,
        email: data.email || null,
        license: data.license || null,
      });
      setLogoUrl(resolveAssetUrl(updated.logoUrl));
      setSuccess('Hospital profile saved.');
      reset(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to save settings');
    }
  });

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !accessToken || !canEdit) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Logo must be 4 MB or smaller');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const updated = await uploadHospitalLogo(accessToken, file);
      setLogoUrl(resolveAssetUrl(updated.logoUrl));
      setSuccess('Logo uploaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logo upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  if (isLoading || !accessToken) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }

  return (
    <DashboardShell
      title="Hospital Profile"
      action={
        <Link href="/settings" className="text-sm text-[var(--primary)] hover:underline">
          ← Settings
        </Link>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {success && <p className="mb-4 text-sm text-green-700">{success}</p>}

      <form onSubmit={onSubmit} className="max-w-2xl space-y-6">
        <section className="rounded-xl border border-[var(--border)] p-6">
          <h2 className="font-semibold">Identity</h2>
          <div className="mt-4 flex items-start gap-6">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--muted)]">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="Hospital logo" className="h-full w-full object-contain" />
              ) : (
                <span className="text-xs text-slate-400">No logo</span>
              )}
            </div>
            {canEdit && (
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="text-sm"
                  disabled={uploading}
                  onChange={(e) => void handleLogoChange(e)}
                />
                <p className="mt-1 text-xs text-slate-500">JPEG, PNG, or WebP — max 4 MB</p>
              </div>
            )}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium">Hospital name *</label>
              <input
                {...register('name')}
                disabled={!canEdit}
                className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60"
              />
              {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium">Address</label>
              <textarea
                {...register('address')}
                disabled={!canEdit}
                rows={2}
                className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Phone</label>
              <input {...register('phone')} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-sm font-medium">Email</label>
              <input type="email" {...register('email')} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60" />
              {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium">License number</label>
              <input {...register('license')} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60" />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--border)] p-6">
          <h2 className="font-semibold">Localization & billing defaults</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium">Currency</label>
              <input {...register('currency')} disabled={!canEdit} maxLength={3} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 uppercase disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-sm font-medium">Date format</label>
              <select {...register('dateFormat')} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60">
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Tax / VAT %</label>
              <input type="number" step="0.01" {...register('taxPercent')} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-sm font-medium">Invoice prefix</label>
              <input {...register('invoicePrefix')} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-sm font-medium">Voucher prefix</label>
              <input {...register('voucherPrefix')} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60" />
            </div>
          </div>
        </section>

        {canEdit && (
          <button
            type="submit"
            disabled={isSubmitting || !isDirty}
            className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {isSubmitting ? 'Saving…' : 'Save hospital profile'}
          </button>
        )}
      </form>
    </DashboardShell>
  );
}
