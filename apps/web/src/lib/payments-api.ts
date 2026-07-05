import type { CreatePaymentInput, Payment } from '@delta-hms/shared';
import { apiRequest } from './api';

export function fetchOutstanding(token: string) {
  return apiRequest<
    {
      invoiceId: string;
      invoiceNumber: string;
      patient: { id: string; name: string; patientNumber: string };
      grandTotal: number;
      balanceDue: number;
      status: string;
      createdAt: string;
    }[]
  >('/payments/outstanding', { token });
}

export function createPayment(token: string, data: CreatePaymentInput) {
  return apiRequest<Payment>('/payments', { method: 'POST', token, body: JSON.stringify(data) });
}

export function fetchDailySummary(token: string, date?: string) {
  const qs = date ? `?date=${date}` : '';
  return apiRequest<{ date: string; totalCollected: number; paymentCount: number; byMethod: Record<string, number> }>(
    `/payments/daily-summary${qs}`,
    { token },
  );
}
