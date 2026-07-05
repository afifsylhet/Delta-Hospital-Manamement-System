import { apiRequest } from './api';

export function fetchProfitSummary(token: string) {
  return apiRequest<{
    currentBalance: number;
    accruedProfit: number;
    totalWithdrawn: number;
    totalSalaries: number;
    monthWithdrawn: number;
    monthSalaries: number;
  }>('/profit/summary', { token });
}

export function createWithdrawal(
  token: string,
  data: { amount: number; withdrawalDate: string; recipientName: string; paymentMethod: string; notes?: string },
) {
  return apiRequest('/profit/withdrawals', { method: 'POST', token, body: JSON.stringify(data) });
}

export function createSalaryDisbursement(
  token: string,
  data: {
    staffUserId: string;
    payPeriodMonth: number;
    payPeriodYear: number;
    grossAmount: number;
    deductions?: number;
    paymentDate: string;
    paymentMethod: string;
    notes?: string;
  },
) {
  return apiRequest('/profit/salary-disbursements', { method: 'POST', token, body: JSON.stringify(data) });
}
