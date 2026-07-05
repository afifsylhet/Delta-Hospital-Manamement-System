import type { BulkScheduleInput, CreateScheduleInput, ScheduleListQuery } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface ShiftTemplate {
  id: string;
  code: string;
  name: string;
  startTime: string;
  endTime: string;
}

export interface ScheduleEntry {
  id: string;
  userId: string;
  date: string;
  shiftTemplateId: string;
  departmentId: string | null;
  notes: string | null;
  user?: { id: string; name: string; email: string };
  shiftTemplate?: ShiftTemplate;
  department?: { id: string; name: string; code: string } | null;
}

export interface ScheduleListResult {
  items: ScheduleEntry[];
  shiftTemplates: ShiftTemplate[];
  startDate: string;
  endDate: string;
}

export function fetchSchedules(token: string, query: ScheduleListQuery = {}) {
  const qs = new URLSearchParams();
  if (query.startDate) qs.set('startDate', query.startDate);
  if (query.endDate) qs.set('endDate', query.endDate);
  if (query.departmentId) qs.set('departmentId', query.departmentId);
  if (query.userId) qs.set('userId', query.userId);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<ScheduleListResult>(`/schedules${suffix}`, { token });
}

export function createSchedule(token: string, data: CreateScheduleInput) {
  return apiRequest<ScheduleEntry>('/schedules', { method: 'POST', token, body: JSON.stringify(data) });
}

export function bulkUpdateSchedules(token: string, data: BulkScheduleInput) {
  return apiRequest<ScheduleEntry[]>('/schedules/bulk', { method: 'PUT', token, body: JSON.stringify(data) });
}

export function deleteSchedule(token: string, id: string) {
  return apiRequest<{ id: string }>(`/schedules/${id}`, { method: 'DELETE', token });
}
