import type { ReportExportInput, ReportQuery } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface ReportType {
  type: string;
  name: string;
}

export interface ReportData {
  title: string;
  summary: Record<string, unknown>;
  rows: Record<string, unknown>[];
}

export function fetchReportTypes(token: string) {
  return apiRequest<ReportType[]>('/reports', { token });
}

export function fetchReport(token: string, type: string, query: ReportQuery = {}) {
  const qs = new URLSearchParams();
  if (query.from) qs.set('from', query.from);
  if (query.to) qs.set('to', query.to);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<ReportData>(`/reports/${type}${suffix}`, { token });
}

export function exportReport(token: string, type: string, data: ReportExportInput = { format: 'csv' }) {
  return apiRequest<{ filename: string; content: string; format: string }>(`/reports/${type}/export`, {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}
