import type { CreatePrescriptionInput, DispensePrescriptionInput, PrescriptionListQuery } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface PrescriptionItem {
  id: string;
  medicineId: string | null;
  medicineName: string;
  dosage: string | null;
  frequency: string | null;
  duration: string | null;
  instructions: string | null;
  quantity: number;
  dispensedQty: number;
}

export interface Prescription {
  id: string;
  prescriptionNumber: string;
  encounterId: string;
  patientId: string;
  doctorId: string;
  status: string;
  notes: string | null;
  patient?: { id: string; patientNumber: string; name: string };
  doctor?: { id: string; name: string };
  encounter?: { id: string; type: string };
  items?: PrescriptionItem[];
  createdAt: string;
}

export interface PrescriptionListResult {
  items: Prescription[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function fetchPrescriptions(token: string, query: PrescriptionListQuery = { page: 1, limit: 50 }) {
  const qs = new URLSearchParams();
  if (query.patientId) qs.set('patientId', query.patientId);
  if (query.encounterId) qs.set('encounterId', query.encounterId);
  if (query.status) qs.set('status', query.status);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 50));
  return apiRequest<PrescriptionListResult>(`/prescriptions?${qs.toString()}`, { token });
}

export function fetchPrescription(token: string, id: string) {
  return apiRequest<Prescription>(`/prescriptions/${id}`, { token });
}

export function createPrescription(token: string, data: CreatePrescriptionInput) {
  return apiRequest<Prescription>('/prescriptions', { method: 'POST', token, body: JSON.stringify(data) });
}

export function dispensePrescription(token: string, id: string, data: DispensePrescriptionInput) {
  return apiRequest<Prescription>(`/prescriptions/${id}/dispense`, { method: 'POST', token, body: JSON.stringify(data) });
}
