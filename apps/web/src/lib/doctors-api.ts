import type { CreateDoctorInput, Doctor, DoctorListQuery, UpdateDoctorInput } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface DoctorListResult {
  items: Doctor[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function fetchDoctors(token: string, query: DoctorListQuery = { page: 1, limit: 20 }) {
  const qs = new URLSearchParams();
  if (query.q) qs.set('q', query.q);
  if (query.departmentId) qs.set('departmentId', query.departmentId);
  if (query.activeOnly) qs.set('activeOnly', 'true');
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 20));
  return apiRequest<DoctorListResult>(`/doctors?${qs.toString()}`, { token });
}

export function fetchActiveDoctors(token: string) {
  return fetchDoctors(token, { page: 1, limit: 100, activeOnly: true });
}

export function fetchDoctor(token: string, id: string) {
  return apiRequest<Doctor>(`/doctors/${id}`, { token });
}

export function createDoctor(token: string, data: CreateDoctorInput) {
  return apiRequest<Doctor>('/doctors', { method: 'POST', token, body: JSON.stringify(data) });
}

export function updateDoctor(token: string, id: string, data: UpdateDoctorInput) {
  return apiRequest<Doctor>(`/doctors/${id}`, { method: 'PATCH', token, body: JSON.stringify(data) });
}

export function deleteDoctor(token: string, id: string) {
  return apiRequest<{ message: string }>(`/doctors/${id}`, { method: 'DELETE', token });
}
