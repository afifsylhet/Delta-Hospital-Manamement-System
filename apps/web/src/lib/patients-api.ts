import type {
  CreatePatientInput,
  Patient,
  PatientListQuery,
  UpdatePatientInput,
} from '@delta-hms/shared';
import { apiRequest } from './api';

export interface PatientListResult {
  items: Patient[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function fetchPatients(token: string, query: PatientListQuery = { page: 1, limit: 20 }) {
  const qs = new URLSearchParams();
  if (query.q) qs.set('q', query.q);
  if (query.type) qs.set('type', query.type);
  if (query.status) qs.set('status', query.status);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 20));
  return apiRequest<PatientListResult>(`/patients?${qs.toString()}`, { token });
}

export function searchPatients(token: string, q: string) {
  return apiRequest<Pick<Patient, 'id' | 'patientNumber' | 'name' | 'phone' | 'type' | 'status'>[]>(
    `/patients/search?q=${encodeURIComponent(q)}`,
    { token },
  );
}

export function fetchPatient(token: string, id: string) {
  return apiRequest<Patient>(`/patients/${id}`, { token });
}

export function createPatient(token: string, data: CreatePatientInput) {
  return apiRequest<Patient>('/patients', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function updatePatient(token: string, id: string, data: UpdatePatientInput) {
  return apiRequest<Patient>(`/patients/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  });
}

export function deletePatient(token: string, id: string) {
  return apiRequest<{ message: string }>(`/patients/${id}`, { method: 'DELETE', token });
}

export function fetchPatientTimeline(token: string, id: string) {
  return apiRequest<{
    encounters: {
      id: string;
      type: string;
      status: string;
      chiefComplaint: string | null;
      doctor: { id: string; name: string };
      department: { id: string; name: string; code: string };
      createdAt: string;
    }[];
    invoices: unknown[];
    labOrders: unknown[];
    prescriptions: unknown[];
    admissions: unknown[];
  }>(`/patients/${id}/timeline`, { token });
}
