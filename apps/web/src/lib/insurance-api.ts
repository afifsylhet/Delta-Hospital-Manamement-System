import type { CreateInsuranceClaimInput, InsuranceClaimListQuery, UpdateInsuranceClaimInput } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface InsuranceProvider {
  id: string;
  name: string;
  code: string;
  phone: string | null;
  email: string | null;
  contactPerson: string | null;
}

export interface InsuranceClaim {
  id: string;
  claimNumber: string;
  patientId: string;
  invoiceId: string;
  providerId: string;
  status: string;
  claimedAmount: number;
  approvedAmount: number | null;
  coverageAmount: number | null;
  patientResponsibility: number | null;
  submittedAt: string | null;
  notes: string | null;
  patient?: { id: string; patientNumber: string; name: string };
  invoice?: { id: string; invoiceNumber: string; grandTotal: number; balanceDue: number; status: string };
  provider?: { id: string; name: string; code: string };
  createdAt: string;
  updatedAt: string;
}

export interface InsuranceClaimListResult {
  items: InsuranceClaim[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function fetchInsuranceProviders(token: string) {
  return apiRequest<InsuranceProvider[]>('/insurance-providers', { token });
}

export function fetchInsuranceClaims(token: string, query: InsuranceClaimListQuery = { page: 1, limit: 50 }) {
  const qs = new URLSearchParams();
  if (query.patientId) qs.set('patientId', query.patientId);
  if (query.providerId) qs.set('providerId', query.providerId);
  if (query.status) qs.set('status', query.status);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 50));
  return apiRequest<InsuranceClaimListResult>(`/insurance-claims?${qs.toString()}`, { token });
}

export function fetchInsuranceClaim(token: string, id: string) {
  return apiRequest<InsuranceClaim>(`/insurance-claims/${id}`, { token });
}

export function createInsuranceClaim(token: string, data: CreateInsuranceClaimInput) {
  return apiRequest<InsuranceClaim>('/insurance-claims', { method: 'POST', token, body: JSON.stringify(data) });
}

export function updateInsuranceClaim(token: string, id: string, data: UpdateInsuranceClaimInput) {
  return apiRequest<InsuranceClaim>(`/insurance-claims/${id}`, { method: 'PATCH', token, body: JSON.stringify(data) });
}
