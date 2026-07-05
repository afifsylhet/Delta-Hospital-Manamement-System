import { prisma } from '@delta-hms/database';
import type { SearchQuery } from '@delta-hms/shared';

export interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export async function globalSearch(query: SearchQuery) {
  const q = query.q.trim();
  const limit = query.limit;
  const perType = Math.max(3, Math.ceil(limit / 5));
  const results: SearchResult[] = [];

  const [patients, invoices, doctors, medicines, labOrders] = await Promise.all([
    prisma.patient.findMany({
      where: {
        deletedAt: null,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { phone: { contains: q } },
          { patientNumber: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: perType,
      select: { id: true, name: true, patientNumber: true, phone: true },
    }),
    prisma.invoice.findMany({
      where: { invoiceNumber: { contains: q, mode: 'insensitive' } },
      take: perType,
      include: { patient: { select: { name: true } } },
    }),
    prisma.doctor.findMany({
      where: {
        deletedAt: null,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { specialty: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: perType,
      select: { id: true, name: true, specialty: true },
    }),
    prisma.medicine.findMany({
      where: {
        deletedAt: null,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { genericName: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: perType,
      select: { id: true, name: true, genericName: true },
    }),
    prisma.labOrder.findMany({
      where: { orderNumber: { contains: q, mode: 'insensitive' } },
      take: perType,
      include: { patient: { select: { name: true } } },
    }),
  ]);

  for (const p of patients) {
    results.push({ type: 'patient', id: p.id, title: p.name, subtitle: `${p.patientNumber} · ${p.phone}`, href: `/patients/${p.id}` });
  }
  for (const inv of invoices) {
    results.push({ type: 'invoice', id: inv.id, title: inv.invoiceNumber, subtitle: inv.patient?.name ?? '', href: `/invoices/${inv.id}` });
  }
  for (const d of doctors) {
    results.push({ type: 'doctor', id: d.id, title: d.name, subtitle: d.specialty ?? '', href: `/doctors/${d.id}` });
  }
  for (const m of medicines) {
    results.push({ type: 'medicine', id: m.id, title: m.name, subtitle: m.genericName ?? '', href: '/pharmacy/medicines' });
  }
  for (const o of labOrders) {
    results.push({ type: 'lab-order', id: o.id, title: o.orderNumber, subtitle: o.patient?.name ?? '', href: `/lab/orders/${o.id}` });
  }

  return { query: q, results: results.slice(0, limit), total: results.length };
}

export function getQuickActions(permissions: string[]) {
  const actions: { label: string; href: string; shortcut?: string }[] = [
    { label: 'Go to Dashboard', href: '/dashboard' },
  ];

  if (permissions.includes('patient.create')) actions.push({ label: 'New Patient', href: '/patients/new' });
  if (permissions.includes('invoice.create')) actions.push({ label: 'New Invoice', href: '/invoices/new' });
  if (permissions.includes('encounter.create')) actions.push({ label: 'New Encounter', href: '/encounters/new' });
  if (permissions.includes('expense.create')) actions.push({ label: 'New Expense', href: '/expenses/new' });
  if (permissions.includes('admission.create')) actions.push({ label: 'Admissions', href: '/admissions' });
  if (permissions.includes('report.view')) actions.push({ label: 'Reports', href: '/reports' });

  return actions;
}
