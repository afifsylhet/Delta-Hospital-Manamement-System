import { apiRequest } from './api';

export function fetchCashBook(token: string, date?: string) {
  const qs = date ? `?date=${date}` : '';
  return apiRequest<{
    date: string;
    openingBalance: number;
    totalIncome: number;
    totalExpense: number;
    closingBalance: number;
    isClosed: boolean;
  }>(`/accounting/cash-book${qs}`, { token });
}

export function fetchReceivables(token: string) {
  return apiRequest<{
    totalOutstanding: number;
    aging: { current: number; days30: number; days60: number; days90: number; over90: number };
    items: unknown[];
  }>('/accounting/receivables', { token });
}

export function fetchProfitLoss(token: string) {
  return apiRequest<{
    totalIncome: number;
    totalExpenses: number;
    netProfit: number;
  }>('/accounting/profit-loss', { token });
}
