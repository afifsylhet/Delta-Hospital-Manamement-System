'use client';

import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { exportReport, fetchReport, fetchReportTypes } from '@/lib/reports-api';
import type { ReportData, ReportType } from '@/lib/reports-api';

export default function ReportsPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [types, setTypes] = useState<ReportType[]>([]);
  const [selected, setSelected] = useState<string>('profit-loss');
  const [report, setReport] = useState<ReportData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadTypes = useCallback(async () => {
    if (!accessToken) return;
    try {
      const data = await fetchReportTypes(accessToken);
      setTypes(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load reports');
    }
  }, [accessToken]);

  const loadReport = useCallback(async () => {
    if (!accessToken || !selected) return;
    setLoading(true);
    try {
      const data = await fetchReport(accessToken, selected);
      setReport(data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [accessToken, selected]);

  useEffect(() => {
    if (!isLoading && accessToken) void loadTypes();
  }, [isLoading, accessToken, loadTypes]);

  useEffect(() => {
    if (!isLoading && accessToken && selected) void loadReport();
  }, [isLoading, accessToken, selected, loadReport]);

  async function handleExport() {
    if (!accessToken) return;
    setExporting(true);
    try {
      const data = await exportReport(accessToken, selected);
      const blob = new Blob([data.content], { type: data.format === 'csv' ? 'text/csv' : 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  }

  return (
    <DashboardShell
      title="Reports"
      action={
        <button
          type="button"
          disabled={exporting || !report}
          onClick={() => void handleExport()}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-50"
        >
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      }
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <select
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        className="mb-6 rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
      >
        {types.map((t) => (
          <option key={t.type} value={t.type}>{t.name}</option>
        ))}
      </select>

      {loading ? (
        <p className="text-slate-500">Loading report…</p>
      ) : report ? (
        <div>
          <h2 className="mb-4 text-lg font-semibold">{report.title}</h2>
          <pre className="mb-6 overflow-auto rounded-xl border border-[var(--border)] bg-[var(--muted)] p-4 text-xs">
            {JSON.stringify(report.summary, null, 2)}
          </pre>
          <div className="overflow-auto rounded-xl border border-[var(--border)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--muted)] text-xs uppercase text-slate-500">
                <tr>
                  {report.rows[0] && Object.keys(report.rows[0]).map((k) => (
                    <th key={k} className="px-4 py-3">{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.rows.slice(0, 50).map((row, i) => (
                  <tr key={i} className="border-t border-[var(--border)]">
                    {Object.values(row).map((v, j) => (
                      <td key={j} className="px-4 py-3">{String(v ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {report.rows.length > 50 && (
              <p className="p-4 text-xs text-slate-500">Showing 50 of {report.rows.length} rows — export for full data</p>
            )}
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
