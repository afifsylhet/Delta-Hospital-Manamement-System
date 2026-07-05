import type {
  BillingCategory,
  CategoryListQuery,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '@delta-hms/shared';
import { apiRequest } from './api';

export function fetchCategories(token: string, query: CategoryListQuery = {}) {
  const qs = new URLSearchParams();
  if (query.q) qs.set('q', query.q);
  if (query.type) qs.set('type', query.type);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<BillingCategory[]>(`/categories${suffix}`, { token });
}

export function fetchCategory(token: string, id: string) {
  return apiRequest<BillingCategory>(`/categories/${id}`, { token });
}

export function createCategory(token: string, data: CreateCategoryInput) {
  return apiRequest<BillingCategory>('/categories', { method: 'POST', token, body: JSON.stringify(data) });
}

export function updateCategory(token: string, id: string, data: UpdateCategoryInput) {
  return apiRequest<BillingCategory>(`/categories/${id}`, { method: 'PATCH', token, body: JSON.stringify(data) });
}

export function deleteCategory(token: string, id: string) {
  return apiRequest<{ message: string }>(`/categories/${id}`, { method: 'DELETE', token });
}
