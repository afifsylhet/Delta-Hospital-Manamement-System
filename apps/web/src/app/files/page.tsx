'use client';

import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import { deleteFile, fetchFiles, uploadFile } from '@/lib/system-api';
import type { FileResponse } from '@delta-hms/shared';

export default function FilesPage() {
  const { accessToken, isLoading } = useRequireAuth();
  const [items, setItems] = useState<FileResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await fetchFiles(accessToken);
      setItems(data.items);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to load files');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!isLoading && accessToken) void load();
  }, [isLoading, accessToken, load]);

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !accessToken) return;

    if (file.size > 4 * 1024 * 1024) {
      setError('File exceeds 4 MB limit');
      return;
    }

    setUploading(true);
    try {
      await uploadFile(accessToken, file);
      await load();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  async function handleDelete(id: string) {
    if (!accessToken) return;
    try {
      await deleteFile(accessToken, id);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Delete failed');
    }
  }

  return (
    <DashboardShell
      title="Files"
      action={
        <label className="cursor-pointer rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white">
          {uploading ? 'Uploading…' : 'Upload file'}
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            className="hidden"
            disabled={uploading}
            onChange={(e) => void handleUpload(e)}
          />
        </label>
      }
    >
      <p className="mb-4 text-sm text-slate-500">
        PDF, JPEG, or PNG — max 4 MB. Attachments can be linked to patients, lab orders, expenses, or claims.
      </p>

      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">No files uploaded yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-slate-50 dark:bg-slate-900">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((file) => (
                <tr key={file.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3">{file.originalName}</td>
                  <td className="px-4 py-3">{file.mimeType}</td>
                  <td className="px-4 py-3">{(file.size / 1024).toFixed(1)} KB</td>
                  <td className="px-4 py-3">
                    {file.entityType}
                    {file.entityId ? ` · ${file.entityId.slice(0, 8)}…` : ''}
                  </td>
                  <td className="px-4 py-3">{new Date(file.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">
                    <a
                      href={`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1'}${file.downloadUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mr-3 text-teal-700 hover:underline"
                    >
                      Download
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleDelete(file.id)}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
