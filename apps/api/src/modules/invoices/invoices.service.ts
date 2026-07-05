import { prisma, type InvoiceStatus, type Prisma } from '@delta-hms/database';
import type { CreateInvoiceInput, InvoiceListQuery, VoidInvoiceInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';
import { logger } from '../../utils/logger.js';
import { sumMoney, toMoney } from '../../utils/money.js';
import { calculateInvoice, deriveInvoiceStatus } from './invoice-calculator.js';

const invoiceInclude = {
  patient: { select: { id: true, patientNumber: true, name: true } },
  lineItems: true,
  payments: { select: { amount: true } },
} satisfies Prisma.InvoiceInclude;

function formatInvoice(invoice: {
  id: string;
  invoiceNumber: string;
  patientId: string;
  encounterId: string | null;
  status: InvoiceStatus;
  subtotal: Prisma.Decimal;
  discountTotal: Prisma.Decimal;
  taxTotal: Prisma.Decimal;
  grandTotal: Prisma.Decimal;
  balanceDue: Prisma.Decimal;
  discountType: string | null;
  discountValue: Prisma.Decimal | null;
  discountReason: string | null;
  createdAt: Date;
  issuedAt: Date | null;
  patient?: { id: string; patientNumber: string; name: string };
  lineItems?: {
    id: string;
    categoryId: string;
    billingItemId: string | null;
    itemName: string;
    unitPrice: Prisma.Decimal;
    quantity: number;
    lineDiscount: Prisma.Decimal;
    taxAmount: Prisma.Decimal;
    lineTotal: Prisma.Decimal;
  }[];
  payments?: { amount: Prisma.Decimal }[];
}) {
  const paidTotal = sumMoney((invoice.payments ?? []).map((p) => Number(p.amount)));
  return {
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    patientId: invoice.patientId,
    encounterId: invoice.encounterId,
    status: invoice.status,
    subtotal: Number(invoice.subtotal),
    discountTotal: Number(invoice.discountTotal),
    taxTotal: Number(invoice.taxTotal),
    grandTotal: Number(invoice.grandTotal),
    balanceDue: Number(invoice.balanceDue),
    discountType: invoice.discountType,
    discountValue: invoice.discountValue ? Number(invoice.discountValue) : null,
    discountReason: invoice.discountReason,
    patient: invoice.patient,
    paidTotal,
    lineItems: invoice.lineItems?.map((l) => ({
      id: l.id,
      categoryId: l.categoryId,
      billingItemId: l.billingItemId,
      itemName: l.itemName,
      unitPrice: Number(l.unitPrice),
      quantity: l.quantity,
      lineDiscount: Number(l.lineDiscount),
      taxAmount: Number(l.taxAmount),
      lineTotal: Number(l.lineTotal),
    })),
    createdAt: invoice.createdAt.toISOString(),
    issuedAt: invoice.issuedAt?.toISOString() ?? null,
  };
}

export async function listInvoices(query: InvoiceListQuery) {
  const { page, limit, q, patientId, status } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.InvoiceWhereInput = {
    ...(patientId ? { patientId } : {}),
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { invoiceNumber: { contains: q, mode: 'insensitive' } },
            { patient: { name: { contains: q, mode: 'insensitive' } } },
            { patient: { patientNumber: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: invoiceInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.invoice.count({ where }),
  ]);

  return {
    items: items.map(formatInvoice),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getInvoiceById(id: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: invoiceInclude,
  });
  if (!invoice) throw new AppError(404, 'NOT_FOUND', 'Invoice not found');
  return formatInvoice(invoice);
}

export async function previewInvoice(input: CreateInvoiceInput) {
  return calculateInvoice(input);
}

export async function createInvoice(input: CreateInvoiceInput, createdById: string) {
  const patient = await prisma.patient.findFirst({
    where: { id: input.patientId, deletedAt: null, status: 'ACTIVE' },
  });
  if (!patient) throw new AppError(400, 'INVALID_PATIENT', 'Patient not found');

  const calc = await calculateInvoice(input);
  const invoiceNumber = await nextDocumentNumber('INVOICE');
  const now = new Date();
  const today = now.toISOString().slice(0, 10);

  const initialPay = input.initialPayment?.amount ?? 0;
  if (initialPay > calc.grandTotal) {
    throw new AppError(400, 'OVERPAYMENT', 'Initial payment exceeds invoice total');
  }

  const balanceDue = toMoney(calc.grandTotal - initialPay);
  const paidTotal = initialPay;
  const status = deriveInvoiceStatus(balanceDue, calc.grandTotal, paidTotal);

  const invoice = await prisma.$transaction(async (tx) => {
    const inv = await tx.invoice.create({
      data: {
        invoiceNumber,
        patientId: input.patientId,
        encounterId: input.encounterId,
        status,
        subtotal: calc.subtotal,
        discountTotal: calc.discountTotal,
        taxTotal: calc.taxTotal,
        grandTotal: calc.grandTotal,
        balanceDue,
        discountType: input.discount?.type,
        discountValue: input.discount?.value,
        discountReason: input.discount?.reason,
        createdById,
        issuedAt: now,
        lineItems: {
          create: calc.lineItems.map((l) => ({
            categoryId: l.categoryId,
            billingItemId: l.billingItemId,
            itemName: l.itemName,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
            lineDiscount: l.lineDiscount,
            taxAmount: l.taxAmount,
            lineTotal: l.lineTotal,
            snapshot: l.snapshot,
          })),
        },
      },
      include: { lineItems: true },
    });

    for (const line of inv.lineItems) {
      await tx.incomeRecord.create({
        data: {
          sourceType: 'INVOICE',
          invoiceId: inv.id,
          invoiceLineItemId: line.id,
          categoryId: line.categoryId,
          amount: line.lineTotal,
          date: new Date(today),
          description: `${line.itemName} — ${invoiceNumber}`,
        },
      });
    }

    if (input.initialPayment && initialPay > 0) {
      const receiptNumber = await nextDocumentNumber('PAYMENT');
      await tx.payment.create({
        data: {
          invoiceId: inv.id,
          amount: initialPay,
          method: input.initialPayment.method,
          reference: input.initialPayment.reference,
          receiptNumber,
          collectedById: createdById,
        },
      });
    }

    return inv;
  });

  logger.info({ invoiceId: invoice.id, invoiceNumber }, 'Invoice created');
  return getInvoiceById(invoice.id);
}

export async function voidInvoice(id: string, input: VoidInvoiceInput, voidedById: string) {
  const invoice = await prisma.invoice.findUnique({ where: { id }, include: { payments: true } });
  if (!invoice) throw new AppError(404, 'NOT_FOUND', 'Invoice not found');
  if (invoice.status === 'VOID') throw new AppError(400, 'ALREADY_VOID', 'Invoice is already voided');
  if (invoice.payments.length > 0) {
    throw new AppError(400, 'HAS_PAYMENTS', 'Cannot void invoice with payments. Process refunds first.');
  }

  await prisma.invoice.update({
    where: { id },
    data: {
      status: 'VOID',
      voidReason: input.reason,
      voidedAt: new Date(),
      voidedById,
      balanceDue: 0,
    },
  });

  return getInvoiceById(id);
}

export function getInvoicePrintData(id: string) {
  return getInvoiceById(id);
}
