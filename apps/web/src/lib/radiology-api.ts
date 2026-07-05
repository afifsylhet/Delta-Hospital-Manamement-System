import type { CreateImagingOrderInput, ImagingListQuery } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface ImagingStudy {
  id: string;
  code: string;
  name: string;
  modality: string | null;
  price: number;
}

export interface ImagingOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  patient?: { id: string; patientNumber: string; name: string };
  doctor?: { id: string; name: string };
  study?: { id: string; code: string; name: string; modality: string | null };
  scheduledAt: string | null;
  createdAt: string;
}

export interface ImagingOrderListResult {
  items: ImagingOrderSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ImagingOrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  patient?: { id: string; patientNumber: string; name: string };
  doctor?: { id: string; name: string };
  study?: { id: string; code: string; name: string; modality: string | null };
  scheduledAt: string | null;
  report: { findings: string | null; impression: string | null; reportedAt: string } | null;
  createdAt: string;
}

export function fetchImagingStudies(token: string) {
  return apiRequest<ImagingStudy[]>('/imaging-studies', { token });
}

export function fetchImagingOrders(token: string, query: ImagingListQuery = { page: 1, limit: 50 }) {
  const qs = new URLSearchParams();
  if (query.patientId) qs.set('patientId', query.patientId);
  if (query.status) qs.set('status', query.status);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 50));
  return apiRequest<ImagingOrderListResult>(`/imaging-orders?${qs.toString()}`, { token });
}

export function fetchImagingOrder(token: string, id: string) {
  return apiRequest<ImagingOrderDetail>(`/imaging-orders/${id}`, { token });
}

export function createImagingOrder(token: string, data: CreateImagingOrderInput) {
  return apiRequest<ImagingOrderDetail>('/imaging-orders', { method: 'POST', token, body: JSON.stringify(data) });
}
