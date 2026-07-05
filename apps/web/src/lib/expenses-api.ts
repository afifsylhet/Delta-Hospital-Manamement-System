import type { CreateExpenseInput, Expense, ExpenseListQuery } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface ExpenseListResult {
  items: Expense[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function fetchExpenses(token: string, query: ExpenseListQuery = { page: 1, limit: 20 }) {
  const qs = new URLSearchParams();
  if (query.q) qs.set('q', query.q);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 20));
  return apiRequest<ExpenseListResult>(`/expenses?${qs.toString()}`, { token });
}

export function createExpense(token: string, data: CreateExpenseInput) {
  return apiRequest<Expense>('/expenses', { method: 'POST', token, body: JSON.stringify(data) });
}
