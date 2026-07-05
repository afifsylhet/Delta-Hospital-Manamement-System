import type { CreateLeaveRequestInput, LeaveBalanceQuery, LeaveListQuery, RejectLeaveRequestInput } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface LeaveRequest {
  id: string;
  userId: string;
  type: string;
  startDate: string;
  endDate: string;
  days: number;
  status: string;
  reason: string | null;
  approverId: string | null;
  approvedAt: string | null;
  rejectedReason: string | null;
  user?: { id: string; name: string; email: string };
  approver?: { id: string; name: string } | null;
  createdAt: string;
}

export interface LeaveListResult {
  items: LeaveRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LeaveBalance {
  id: string;
  userId: string;
  user?: { id: string; name: string; email: string };
  year: number;
  type: string;
  total: number;
  used: number;
  remaining: number;
}

export function fetchLeaveRequests(token: string, query: LeaveListQuery = { page: 1, limit: 50 }) {
  const qs = new URLSearchParams();
  if (query.userId) qs.set('userId', query.userId);
  if (query.status) qs.set('status', query.status);
  qs.set('page', String(query.page ?? 1));
  qs.set('limit', String(query.limit ?? 50));
  return apiRequest<LeaveListResult>(`/leave-requests?${qs.toString()}`, { token });
}

export function createLeaveRequest(token: string, data: CreateLeaveRequestInput) {
  return apiRequest<LeaveRequest>('/leave-requests', { method: 'POST', token, body: JSON.stringify(data) });
}

export function approveLeaveRequest(token: string, id: string) {
  return apiRequest<LeaveRequest>(`/leave-requests/${id}/approve`, { method: 'POST', token });
}

export function rejectLeaveRequest(token: string, id: string, data: RejectLeaveRequestInput) {
  return apiRequest<LeaveRequest>(`/leave-requests/${id}/reject`, { method: 'POST', token, body: JSON.stringify(data) });
}

export function fetchLeaveBalances(token: string, query: LeaveBalanceQuery = {}) {
  const qs = new URLSearchParams();
  if (query.userId) qs.set('userId', query.userId);
  if (query.year) qs.set('year', String(query.year));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<LeaveBalance[]>(`/leave-balances${suffix}`, { token });
}
