import { prisma } from '@delta-hms/database';
import type { ReportExportInput, ReportQuery, ReportType } from '@delta-hms/shared';
import { getOccupancySummary } from '../admissions/admissions.service.js';
import { getProfitLoss, getReceivables } from '../accounting/accounting.service.js';
import { getPharmacyAlerts } from '../pharmacy/pharmacy.service.js';
import { getCurrentBalance } from '../profit/profit.service.js';
import { AppError } from '../../middleware/error-handler.js';
import { sumMoney } from '../../utils/money.js';

const REPORT_LABELS: Record<ReportType, string> = {
  'profit-loss': 'Profit & Loss',
  'profit-ledger': 'Profit Ledger',
  'invoice-summary': 'Invoice / Sales Summary',
  'pharmacy-stock': 'Pharmacy Stock',
  'lab-volume': 'Lab Volume & Revenue',
  'patient-demographics': 'Patient Demographics',
  'doctor-performance': 'Doctor Performance',
  'bed-occupancy': 'Bed Occupancy',
  'receivables-aging': 'Receivables Aging',
  'audit-summary': 'Audit Log Summary',
};

export function listReportTypes() {
  return Object.entries(REPORT_LABELS).map(([type, name]) => ({ type, name }));
}

async function generateReport(type: ReportType, query: ReportQuery) {
  switch (type) {
    case 'profit-loss': {
      const pl = await getProfitLoss(query);
      return { title: REPORT_LABELS[type], summary: pl, rows: [{ label: 'Total income', value: pl.totalIncome }, { label: 'Total expenses', value: pl.totalExpenses }, { label: 'Net profit', value: pl.netProfit }] };
    }
    case 'profit-ledger': {
      const [withdrawals, salaries, balance] = await Promise.all([
        prisma.profitWithdrawal.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { createdBy: { select: { name: true } } } }),
        prisma.salaryDisbursement.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { staffUser: { select: { name: true } } } }),
        getCurrentBalance(),
      ]);
      return {
        title: REPORT_LABELS[type],
        summary: balance,
        rows: [
          ...withdrawals.map((w) => ({ type: 'WITHDRAWAL', date: w.withdrawalDate.toISOString().slice(0, 10), amount: Number(w.amount), party: w.recipientName })),
          ...salaries.map((s) => ({ type: 'SALARY', date: s.paymentDate.toISOString().slice(0, 10), amount: Number(s.netAmount), party: s.staffUser.name })),
        ],
      };
    }
    case 'invoice-summary': {
      const invoices = await prisma.invoice.findMany({
        where: query.from || query.to ? { createdAt: { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lte: new Date(query.to) } : {}) } } : {},
        include: { patient: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 500,
      });
      const total = sumMoney(invoices.map((i) => Number(i.grandTotal)));
      return {
        title: REPORT_LABELS[type],
        summary: { count: invoices.length, total },
        rows: invoices.map((i) => ({ invoiceNumber: i.invoiceNumber, patient: i.patient?.name, total: Number(i.grandTotal), status: i.status, date: i.createdAt.toISOString().slice(0, 10) })),
      };
    }
    case 'pharmacy-stock': {
      const [medicines, alerts] = await Promise.all([
        prisma.medicine.findMany({ where: { deletedAt: null }, include: { batches: { where: { quantity: { gt: 0 } } } } }),
        getPharmacyAlerts(),
      ]);
      return {
        title: REPORT_LABELS[type],
        summary: { medicineCount: medicines.length, lowStock: alerts.lowStock.length, expiring: alerts.expiring.length },
        rows: medicines.map((m) => ({ name: m.name, stock: m.batches.reduce((s, b) => s + b.quantity, 0), isActive: m.isActive })),
      };
    }
    case 'lab-volume': {
      const orders = await prisma.labOrder.findMany({
        include: { items: true, patient: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 500,
      });
      const revenue = sumMoney(orders.flatMap((o) => o.items.map((i) => Number(i.price))));
      return {
        title: REPORT_LABELS[type],
        summary: { orderCount: orders.length, revenue, completed: orders.filter((o) => o.status === 'COMPLETED').length },
        rows: orders.map((o) => ({ orderNumber: o.orderNumber, patient: o.patient?.name, tests: o.items.length, status: o.status, date: o.createdAt.toISOString().slice(0, 10) })),
      };
    }
    case 'patient-demographics': {
      const patients = await prisma.patient.findMany({ where: { deletedAt: null }, select: { gender: true, type: true, status: true } });
      const byGender: Record<string, number> = {};
      const byType: Record<string, number> = {};
      for (const p of patients) {
        byGender[p.gender] = (byGender[p.gender] ?? 0) + 1;
        byType[p.type] = (byType[p.type] ?? 0) + 1;
      }
      return { title: REPORT_LABELS[type], summary: { total: patients.length, byGender, byType }, rows: Object.entries(byGender).map(([gender, count]) => ({ gender, count })) };
    }
    case 'doctor-performance': {
      const doctors = await prisma.doctor.findMany({
        where: { deletedAt: null, isActive: true },
        include: { _count: { select: { encounters: true } } },
      });
      return {
        title: REPORT_LABELS[type],
        summary: { doctorCount: doctors.length },
        rows: doctors.map((d) => ({ name: d.name, specialty: d.specialty, encounters: d._count.encounters, fee: Number(d.consultationFee) })),
      };
    }
    case 'bed-occupancy': {
      const occupancy = await getOccupancySummary();
      const wards = await prisma.ward.findMany({ where: { deletedAt: null }, include: { beds: true } });
      return {
        title: REPORT_LABELS[type],
        summary: occupancy,
        rows: wards.map((w) => ({
          ward: w.name,
          total: w.beds.length,
          occupied: w.beds.filter((b) => b.status === 'OCCUPIED').length,
          available: w.beds.filter((b) => b.status === 'AVAILABLE').length,
        })),
      };
    }
    case 'receivables-aging': {
      const data = await getReceivables();
      return { title: REPORT_LABELS[type], summary: { totalOutstanding: data.totalOutstanding, aging: data.aging }, rows: data.items };
    }
    case 'audit-summary': {
      const logs = await prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 500,
        include: { user: { select: { name: true, email: true } } },
      });
      const byModule: Record<string, number> = {};
      for (const l of logs) byModule[l.module] = (byModule[l.module] ?? 0) + 1;
      return {
        title: REPORT_LABELS[type],
        summary: { total: logs.length, byModule },
        rows: logs.map((l) => ({ createdAt: l.createdAt.toISOString(), user: l.user?.email, action: l.action, module: l.module, entityType: l.entityType })),
      };
    }
    default:
      throw new AppError(400, 'INVALID_REPORT', 'Unknown report type');
  }
}

function rowsToCsv(rows: Record<string, unknown>[]) {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]!);
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(','));
  }
  return lines.join('\n');
}

export async function getReport(type: string, query: ReportQuery) {
  if (!(type in REPORT_LABELS)) throw new AppError(404, 'NOT_FOUND', 'Report type not found');
  return generateReport(type as ReportType, query);
}

export async function exportReport(type: string, input: ReportExportInput) {
  const report = await generateReport(type as ReportType, input);
  const format = input.format ?? 'csv';
  if (format === 'json') {
    return { filename: `${type}-${new Date().toISOString().slice(0, 10)}.json`, content: JSON.stringify(report, null, 2), format };
  }
  const rows = (report.rows as Record<string, unknown>[]) ?? [];
  return { filename: `${type}-${new Date().toISOString().slice(0, 10)}.csv`, content: rowsToCsv(rows), format: 'csv' };
}
