'use client';

import { useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { commitImport, previewImport } from '@/lib/import-api';
import type { ImportEntity } from '@delta-hms/shared';

const ENTITIES: { value: ImportEntity; label: string; template: string }[] = [
  { value: 'patients', label: 'Patients', template: 'name,phone,gender,age,type' },
  { value: 'medicines', label: 'Medicines', template: 'name,genericName,strength,form' },
  { value: 'lab-tests', label: 'Lab tests', template: 'code,name,category,price' },
  { value: 'categories', label: 'Categories', template: 'type,name,code,defaultPrice' },
];

export default function ImportPage() {
  const { accessToken } = useRequireAuth();
  const [entity, setEntity] = useState<ImportEntity>('patients');
  const [csv, setCsv] = useState('');
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof previewImport>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handlePreview() {
    if (!accessToken || !csv.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await previewImport(accessToken, entity, { csv });
      setPreview(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Preview failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleCommit() {
    if (!accessToken || !preview) return;
    const validRows = preview.rows.filter((r) => r.valid && r.data).map((r) => r.data!);
    if (validRows.length === 0) return;
    setCommitting(true);
    setError(null);
    try {
      const data = await commitImport(accessToken, entity, { rows: validRows });
      setResult(`Imported ${data.created} rows. ${data.failed} failed.`);
      setPreview(null);
      setCsv('');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Import failed');
    } finally {
      setCommitting(false);
    }
  }

  const template = ENTITIES.find((e) => e.value === entity)?.template ?? '';

  return (
    <DashboardShell title="Import data">
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {result && <p className="mb-4 text-sm text-green-700">{result}</p>}

      <div className="mb-4">
        <label className="mb-1 block text-sm text-slate-500">Entity</label>
        <select
          value={entity}
          onChange={(e) => { setEntity(e.target.value as ImportEntity); setPreview(null); }}
          className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        >
          {ENTITIES.map((e) => (
            <option key={e.value} value={e.value}>{e.label}</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">CSV header row: {template}</p>
      </div>

      <textarea
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        rows={10}
        placeholder={`${template}\n...`}
        className="mb-4 w-full rounded-xl border border-[var(--border)] p-4 font-mono text-sm"
      />

      <div className="flex gap-2">
        <button
          type="button"
          disabled={loading || !csv.trim()}
          onClick={() => void handlePreview()}
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {loading ? 'Validating…' : 'Preview'}
        </button>
        {preview && preview.validCount > 0 && (
          <button
            type="button"
            disabled={committing}
            onClick={() => void handleCommit()}
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-50"
          >
            {committing ? 'Importing…' : `Commit ${preview.validCount} rows`}
          </button>
        )}
      </div>

      {preview && (
        <div className="mt-6 rounded-xl border border-[var(--border)] p-4 text-sm">
          <p>{preview.validCount} valid · {preview.errorCount} errors · {preview.totalRows} total</p>
          {preview.rows.filter((r) => !r.valid).slice(0, 5).map((r) => (
            <p key={r.row} className="mt-1 text-red-600">Row {r.row}: {r.error}</p>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
