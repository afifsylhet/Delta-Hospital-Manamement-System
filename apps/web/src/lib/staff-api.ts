import type { CreateStaffInput, StaffListQuery, StaffMember, UpdateStaffInput } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface StaffListResult {
  items: StaffMember[];
  total: number;
  page: number;
  limit: number;
}

export interface RoleOption {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

export interface StaffActivity {
  lastLoginAt: string | null;
  activeSessions: number;
  recentSessions: {
    id: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: string;
    expiresAt: string;
    revokedAt: string | null;
  }[];
  recentActions: unknown[];
}

function queryString(params: StaffListQuery) {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.status) qs.set('status', params.status);
  if (params.roleId) qs.set('roleId', params.roleId);
  if (params.departmentId) qs.set('departmentId', params.departmentId);
  qs.set('page', String(params.page));
  qs.set('limit', String(params.limit));
  return qs.toString();
}

export function fetchStaffList(token: string, query: StaffListQuery) {
  return apiRequest<StaffListResult>(`/staff?${queryString(query)}`, { token });
}

export function fetchStaff(token: string, id: string) {
  return apiRequest<StaffMember>(`/staff/${id}`, { token });
}

export function createStaff(token: string, data: CreateStaffInput) {
  return apiRequest<StaffMember>('/staff', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function updateStaff(token: string, id: string, data: UpdateStaffInput) {
  return apiRequest<StaffMember>(`/staff/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  });
}

export function deleteStaff(token: string, id: string) {
  return apiRequest<{ message: string }>(`/staff/${id}`, { method: 'DELETE', token });
}

export function activateStaff(token: string, id: string) {
  return apiRequest<StaffMember>(`/staff/${id}/activate`, { method: 'POST', token });
}

export function deactivateStaff(token: string, id: string) {
  return apiRequest<StaffMember>(`/staff/${id}/deactivate`, { method: 'POST', token });
}

export function fetchStaffActivity(token: string, id: string) {
  return apiRequest<StaffActivity>(`/staff/${id}/activity`, { token });
}

export function fetchRoles(token: string) {
  return apiRequest<RoleOption[]>('/roles', { token });
}

export { fetchDepartmentOptions as fetchDepartments } from './departments-api';
export type { DepartmentOption } from './departments-api';
