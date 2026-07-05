import { prisma } from '@delta-hms/database';
import { getOccupancySummary } from '../admissions/admissions.service.js';
import { getProfitLoss, getReceivables } from '../accounting/accounting.service.js';
import { getPharmacyAlerts } from '../pharmacy/pharmacy.service.js';
import { getCurrentBalance } from '../profit/profit.service.js';

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function getDashboardKpis(roles: string[]) {
  const today = startOfToday();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const isAdmin = roles.includes('ADMIN');
  const isAccountant = roles.includes('ACCOUNTANT') || isAdmin;
  const isReceptionist = roles.includes('RECEPTIONIST') || isAdmin;
  const isPharmacist = roles.includes('PHARMACIST') || isAdmin;
  const isLab = roles.includes('LAB_TECH') || isAdmin;
  const isNurse = roles.includes('NURSE') || isAdmin;

  const kpis: { label: string; value: string | number; href?: string }[] = [];

  if (isAdmin || isAccountant || isReceptionist) {
    const [pl, receivables, profit, todayPatients, todayPayments] = await Promise.all([
      getProfitLoss({}),
      getReceivables(),
      isAdmin || isAccountant ? getCurrentBalance() : Promise.resolve(null),
      prisma.patient.count({ where: { createdAt: { gte: today, lt: tomorrow }, deletedAt: null } }),
      prisma.payment.aggregate({
        where: { createdAt: { gte: today, lt: tomorrow } },
        _sum: { amount: true },
      }),
    ]);

    kpis.push(
      { label: 'Revenue (income)', value: pl.totalIncome, href: '/accounting' },
      { label: 'Expenses', value: pl.totalExpenses, href: '/expenses' },
      { label: 'Receivables', value: receivables.totalOutstanding, href: '/payments/outstanding' },
    );
    if (profit) {
      kpis.push({ label: 'Profit balance', value: profit.currentBalance, href: '/profit' });
    }
    if (isReceptionist || isAdmin) {
      kpis.push({ label: 'New patients today', value: todayPatients, href: '/patients' });
    }
    kpis.push({
      label: 'Collections today',
      value: Number(todayPayments._sum.amount ?? 0),
      href: '/payments/outstanding',
    });
  }

  if (isPharmacist || isAdmin) {
    const alerts = await getPharmacyAlerts();
    kpis.push({ label: 'Low-stock items', value: alerts.lowStock.length, href: '/pharmacy/alerts' });
    kpis.push({ label: 'Expiring batches', value: alerts.expiring.length, href: '/pharmacy/alerts' });
  }

  if (isLab || isAdmin) {
    const [pendingLab, completedToday] = await Promise.all([
      prisma.labOrder.count({ where: { status: { in: ['ORDERED', 'SAMPLE_COLLECTED', 'IN_PROGRESS'] } } }),
      prisma.labOrder.count({ where: { status: 'COMPLETED', updatedAt: { gte: today, lt: tomorrow } } }),
    ]);
    kpis.push({ label: 'Pending lab orders', value: pendingLab, href: '/lab/orders' });
    kpis.push({ label: 'Lab completed today', value: completedToday, href: '/lab/orders' });
  }

  if (isNurse || isAdmin) {
    const [occupancy, admissions] = await Promise.all([
      getOccupancySummary(),
      prisma.admission.count({ where: { status: 'ADMITTED' } }),
    ]);
    kpis.push({ label: 'Active admissions', value: admissions, href: '/admissions' });
    kpis.push({ label: 'Bed occupancy', value: `${occupancy.occupancyRate}%`, href: '/beds' });
    kpis.push({ label: 'Available beds', value: occupancy.available, href: '/beds' });
  }

  return kpis;
}

export async function getActionItems(roles: string[]) {
  const items: { type: string; title: string; count: number; href: string; priority: 'high' | 'medium' | 'low' }[] = [];
  const isAdmin = roles.includes('ADMIN');

  const [unpaidInvoices, pendingLab, pendingRx, pendingLeave] = await Promise.all([
    prisma.invoice.count({ where: { status: { in: ['ISSUED', 'PARTIALLY_PAID'] }, balanceDue: { gt: 0 } } }),
    prisma.labOrder.count({ where: { status: { in: ['ORDERED', 'IN_PROGRESS'] } } }),
    prisma.prescription.count({ where: { status: 'ACTIVE' } }),
    prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
  ]);

  if (unpaidInvoices > 0) {
    items.push({ type: 'finance', title: 'Unpaid invoices', count: unpaidInvoices, href: '/payments/outstanding', priority: 'high' });
  }
  if (pendingLab > 0) {
    items.push({ type: 'clinical', title: 'Pending lab orders', count: pendingLab, href: '/lab/orders', priority: 'medium' });
  }
  if (pendingRx > 0) {
    items.push({ type: 'pharmacy', title: 'Prescriptions to dispense', count: pendingRx, href: '/prescriptions', priority: 'medium' });
  }
  if ((isAdmin || roles.includes('HR_MANAGER')) && pendingLeave > 0) {
    items.push({ type: 'hr', title: 'Leave requests pending', count: pendingLeave, href: '/leave', priority: 'low' });
  }

  const alerts = await getPharmacyAlerts();
  if (alerts.lowStock.length > 0) {
    items.push({ type: 'stock', title: 'Low stock medicines', count: alerts.lowStock.length, href: '/pharmacy/alerts', priority: 'high' });
  }

  return items.sort((a, b) => (a.priority === 'high' ? -1 : a.priority === 'medium' && b.priority === 'low' ? -1 : 1));
}

export async function getDashboardOverview(userId: string, roles: string[]) {
  const today = startOfToday();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [kpis, actionItems, recentInvoices, unreadNotifications] = await Promise.all([
    getDashboardKpis(roles),
    getActionItems(roles),
    prisma.invoice.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { patient: { select: { name: true } } },
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);

  const todayExpense = await prisma.expense.aggregate({
    where: { date: { gte: today, lt: tomorrow }, deletedAt: null },
    _sum: { amount: true },
  });

  return {
    kpis,
    actionItems,
    recentInvoices: recentInvoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      patient: inv.patient?.name,
      grandTotal: Number(inv.grandTotal),
      status: inv.status,
      createdAt: inv.createdAt.toISOString(),
    })),
    todayExpenses: Number(todayExpense._sum.amount ?? 0),
    unreadNotifications,
    roles,
  };
}
