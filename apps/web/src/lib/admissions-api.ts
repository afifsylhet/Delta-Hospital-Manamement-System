import type {
  AdmissionListQuery,
  BedAvailabilityQuery,
  CreateAdmissionInput,
  DischargeAdmissionInput,
  TransferAdmissionInput,
} from '@delta-hms/shared';
import { apiRequest } from './api';

export interface Ward {
  id: string;
  name: string;
  department?: { id: string; name: string; code: string } | null;
  bedCount: number;
  occupiedCount: number;
  availableCount: number;
}

export interface Bed {
  id: string;
  bedNumber: string;
  type: string | null;
  status: string;
  dailyRate: number;
  ward: { id: string; name: string };
}

export interface Admission {
  id: string;
  admissionNumber: string;
  patientId: string;
  bedId: string;
  doctorId: string;
  status: string;
  admittedAt: string;
  dischargedAt: string | null;
  dischargeNotes: string | null;
  notes: string | null;
  lengthOfStayDays: number;
  patient?: { id: string; patientNumber: string; name: string; type: string };
  doctor?: { id: string; name: string };
  bed?: {
    id: string;
    bedNumber: string;
    type: string | null;
    status: string;
    dailyRate: number;
    ward: { id: string; name: string };
  };
  createdAt: string;
}

export interface AdmissionListResult {
  items: Admission[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface OccupancySummary {
  totalBeds: number;
  occupied: number;
  available: number;
  maintenance: number;
  reserved: number;
  occupancyRate: number;
  activeAdmissions: number;
}

export function fetchWards(token: string) {
  return apiRequest<Ward[]>('/wards', { token });
}

export function fetchBeds(token: string) {
  return apiRequest<Bed[]>('/beds', { token });
}

export function fetchBedAvailability(token: string, query: BedAvailabilityQuery = {}) {
  const qs = new URLSearchParams();
  if (query.wardId) qs.set('wardId', query.wardId);
  if (query.type) qs.set('type', query.type);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<Bed[]>(`/beds/availability${suffix}`, { token });
}

export function fetchOccupancy(token: string) {
  return apiRequest<OccupancySummary>('/beds/occupancy', { token });
}

export function fetchAdmissions(token: string, query: AdmissionListQuery = { page: 1, limit: 50 }) {
  const qs = new URLSearchParams();
  if (query.patientId) qs.set('patientId', query.patientId);
  if (query.status) qs.set('status', query.status);
  if (query.wardId) qs.set('wardId', query.wardId);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 50));
  return apiRequest<AdmissionListResult>(`/admissions?${qs.toString()}`, { token });
}

export function fetchAdmission(token: string, id: string) {
  return apiRequest<Admission>(`/admissions/${id}`, { token });
}

export function createAdmission(token: string, data: CreateAdmissionInput) {
  return apiRequest<Admission>('/admissions', { method: 'POST', token, body: JSON.stringify(data) });
}

export function transferAdmission(token: string, id: string, data: TransferAdmissionInput) {
  return apiRequest<Admission>(`/admissions/${id}/transfer`, { method: 'POST', token, body: JSON.stringify(data) });
}

export function dischargeAdmission(token: string, id: string, data: DischargeAdmissionInput) {
  return apiRequest<Admission>(`/admissions/${id}/discharge`, { method: 'POST', token, body: JSON.stringify(data) });
}
