import type { CreateInvoiceInput, Invoice, InvoiceListQuery } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface InvoiceListResult {
  items: Invoice[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function fetchInvoices(token: string, query: InvoiceListQuery = { page: 1, limit: 20 }) {
  const qs = new URLSearchParams();
  if (query.q) qs.set('q', query.q);
  if (query.status) qs.set('status', query.status);
  if (query.patientId) qs.set('patientId', query.patientId);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 20));
  return apiRequest<InvoiceListResult>(`/invoices?${qs.toString()}`, { token });
}

export function fetchInvoice(token: string, id: string) {
  return apiRequest<Invoice>(`/invoices/${id}`, { token });
}

export function calculateInvoice(token: string, data: CreateInvoiceInput) {
  return apiRequest(`/invoices/calculate`, { method: 'POST', token, body: JSON.stringify(data) });
}

export function createInvoice(token: string, data: CreateInvoiceInput) {
  return apiRequest<Invoice>('/invoices', { method: 'POST', token, body: JSON.stringify(data) });
}

export function voidInvoice(token: string, id: string, reason: string) {
  return apiRequest<Invoice>(`/invoices/${id}/void`, {
    method: 'POST',
    token,
    body: JSON.stringify({ reason }),
  });
}
