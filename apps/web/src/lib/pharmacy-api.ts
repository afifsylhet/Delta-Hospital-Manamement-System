import type { CreateMedicineInput, MedicineListQuery, StockInInput } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface MedicineListItem {
  id: string;
  name: string;
  genericName: string | null;
  strength: string | null;
  form: string | null;
  manufacturer: string | null;
  isActive: boolean;
  stockQty: number;
  createdAt: string;
}

export interface MedicineListResult {
  items: MedicineListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PharmacyAlerts {
  expiring: { medicine: string; batchNumber: string; expiryDate: string; quantity: number }[];
  lowStock: { medicineId: string; name: string; quantity: number }[];
}

export function fetchMedicines(token: string, query: MedicineListQuery = { page: 1, limit: 50 }) {
  const qs = new URLSearchParams();
  if (query.q) qs.set('q', query.q);
  if (query.activeOnly) qs.set('activeOnly', 'true');
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 50));
  return apiRequest<MedicineListResult>(`/medicines?${qs.toString()}`, { token });
}

export function createMedicine(token: string, data: CreateMedicineInput) {
  return apiRequest<{ id: string; name: string }>('/medicines', { method: 'POST', token, body: JSON.stringify(data) });
}

export function stockInMedicine(token: string, medicineId: string, data: StockInInput) {
  return apiRequest(`/medicines/${medicineId}/stock-in`, { method: 'POST', token, body: JSON.stringify(data) });
}

export function fetchPharmacyAlerts(token: string) {
  return apiRequest<PharmacyAlerts>('/pharmacy/alerts', { token });
}
