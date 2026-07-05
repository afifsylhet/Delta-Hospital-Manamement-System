import type {
  CreateDepartmentInput,
  Department,
  DepartmentListQuery,
  UpdateDepartmentInput,
} from '@delta-hms/shared';
import { apiRequest } from './api';

export function fetchDepartments(token: string, query: DepartmentListQuery = {}) {
  const qs = new URLSearchParams();
  if (query.q) qs.set('q', query.q);
  if (query.activeOnly) qs.set('activeOnly', 'true');
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<Department[]>(`/departments${suffix}`, { token });
}

export function fetchActiveDepartments(token: string) {
  return fetchDepartments(token, { activeOnly: true });
}

export function fetchDepartment(token: string, id: string) {
  return apiRequest<Department>(`/departments/${id}`, { token });
}

export function createDepartment(token: string, data: CreateDepartmentInput) {
  return apiRequest<Department>('/departments', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function updateDepartment(token: string, id: string, data: UpdateDepartmentInput) {
  return apiRequest<Department>(`/departments/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  });
}

export function deleteDepartment(token: string, id: string) {
  return apiRequest<{ message: string }>(`/departments/${id}`, {
    method: 'DELETE',
    token,
  });
}

/** Lightweight option for dropdowns */
export type DepartmentOption = Pick<Department, 'id' | 'name' | 'code'>;

export async function fetchDepartmentOptions(token: string): Promise<DepartmentOption[]> {
  const items = await fetchActiveDepartments(token);
  return items.map(({ id, name, code }) => ({ id, name, code }));
}
