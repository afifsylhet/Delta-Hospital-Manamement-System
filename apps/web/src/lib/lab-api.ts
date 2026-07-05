import type { CreateLabOrderInput, LabListQuery } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface LabTest {
  id: string;
  code: string;
  name: string;
  category: string | null;
  price: number;
  parameters: { id: string; name: string; unit: string | null; referenceMin: number | null; referenceMax: number | null }[];
}

export interface LabOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  patient?: { id: string; patientNumber: string; name: string };
  doctor?: { id: string; name: string };
  testCount: number;
  createdAt: string;
}

export interface LabOrderListResult {
  items: LabOrderSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LabOrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  patient?: { id: string; patientNumber: string; name: string };
  doctor?: { id: string; name: string };
  sampleCollectedAt: string | null;
  items: {
    id: string;
    test: { id: string; code: string; name: string };
    price: number;
    results: { parameterId: string; parameter: string; value: string; flag: string; unit: string | null }[];
  }[];
  report: { conclusion: string | null; reportedAt: string } | null;
  createdAt: string;
}

export function fetchLabTests(token: string) {
  return apiRequest<LabTest[]>('/lab-tests', { token });
}

export function fetchLabOrders(token: string, query: LabListQuery = { page: 1, limit: 50 }) {
  const qs = new URLSearchParams();
  if (query.patientId) qs.set('patientId', query.patientId);
  if (query.status) qs.set('status', query.status);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 50));
  return apiRequest<LabOrderListResult>(`/lab-orders?${qs.toString()}`, { token });
}

export function fetchLabOrder(token: string, id: string) {
  return apiRequest<LabOrderDetail>(`/lab-orders/${id}`, { token });
}

export function createLabOrder(token: string, data: CreateLabOrderInput) {
  return apiRequest<LabOrderDetail>('/lab-orders', { method: 'POST', token, body: JSON.stringify(data) });
}
