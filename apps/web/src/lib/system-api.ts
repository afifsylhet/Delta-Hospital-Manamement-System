import type { BackupStatus, BackupTriggerResponse, FileResponse, SystemHealthData } from '@delta-hms/shared';
import { apiRequest } from './api';

export function fetchHealth(token?: string | null) {
  return apiRequest<SystemHealthData>('/health', { token });
}

export function fetchBackupStatus(token: string) {
  return apiRequest<BackupStatus>('/system/backup-status', { token });
}

export function triggerBackup(token: string) {
  return apiRequest<BackupTriggerResponse>('/system/backup/trigger', {
    method: 'POST',
    token,
  });
}

export interface FileListResponse {
  items: FileResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function fetchFiles(token: string, page = 1) {
  return apiRequest<FileListResponse>(`/files?page=${page}&limit=20`, { token });
}

export async function uploadFile(
  token: string,
  file: File,
  entityType = 'GENERAL',
  entityId?: string,
) {
  const form = new FormData();
  form.append('file', file);
  form.append('entityType', entityType);
  if (entityId) form.append('entityId', entityId);

  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
  const res = await fetch(`${API_URL}/files/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'include',
    body: form,
  });

  const body = await res.json();
  if (!res.ok || !body.success) {
    throw new Error(body.error?.message ?? 'Upload failed');
  }
  return body.data as FileResponse;
}

export function deleteFile(token: string, id: string) {
  return apiRequest<{ id: string; deletedAt: string }>(`/files/${id}`, {
    method: 'DELETE',
    token,
  });
}
