import type { AuditExportInput, AuditListQuery } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface AuditLogEntry {
  id: string;
  userId: string | null;
  action: string;
  module: string;
  entityType: string | null;
  entityId: string | null;
  oldValues: unknown;
  newValues: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  user?: { id: string; name: string; email: string } | null;
  createdAt: string;
}

export interface AuditListResult {
  items: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function fetchAuditLogs(token: string, query: AuditListQuery = { page: 1, limit: 50 }) {
  const qs = new URLSearchParams();
  if (query.userId) qs.set('userId', query.userId);
  if (query.module) qs.set('module', query.module);
  if (query.action) qs.set('action', query.action);
  if (query.entityType) qs.set('entityType', query.entityType);
  if (query.entityId) qs.set('entityId', query.entityId);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 50));
  return apiRequest<AuditListResult>(`/audit-logs?${qs.toString()}`, { token });
}

export function exportAuditLogs(token: string, data: AuditExportInput = {}) {
  return apiRequest<{ filename: string; csv: string; count: number }>('/audit-logs/export', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}
