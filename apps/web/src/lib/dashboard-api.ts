import { apiRequest } from './api';

export interface DashboardKpi {
  label: string;
  value: string | number;
  href?: string;
}

export interface ActionItem {
  type: string;
  title: string;
  count: number;
  href: string;
  priority: 'high' | 'medium' | 'low';
}

export interface DashboardOverview {
  kpis: DashboardKpi[];
  actionItems: ActionItem[];
  recentInvoices: {
    id: string;
    invoiceNumber: string;
    patient?: string;
    grandTotal: number;
    status: string;
    createdAt: string;
  }[];
  todayExpenses: number;
  unreadNotifications: number;
  roles: string[];
}

export function fetchDashboard(token: string) {
  return apiRequest<DashboardOverview>('/dashboard', { token });
}

export function fetchDashboardKpis(token: string) {
  return apiRequest<DashboardKpi[]>('/dashboard/kpis', { token });
}

export function fetchActionItems(token: string) {
  return apiRequest<ActionItem[]>('/dashboard/action-items', { token });
}
