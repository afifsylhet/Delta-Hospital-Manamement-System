import { prisma, type Prisma } from '@delta-hms/database';
import type { CreatePaymentInput, CreateRefundInput, PaymentListQuery } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';
import { sumMoney, toMoney } from '../../utils/money.js';
import { deriveInvoiceStatus } from '../invoices/invoice-calculator.js';

function formatPayment(payment: {
  id: string;
  invoiceId: string;
  amount: Prisma.Decimal;
  method: string;
  reference: string | null;
  receiptNumber: string;
  createdAt: Date;
  invoice?: {
    id: string;
    invoiceNumber: string;
    patient: { name: string; patientNumber: string };
  };
}) {
  return {
    id: payment.id,
    invoiceId: payment.invoiceId,
    amount: Number(payment.amount),
    method: payment.method,
    reference: payment.reference,
    receiptNumber: payment.receiptNumber,
    createdAt: payment.createdAt.toISOString(),
    invoice: payment.invoice,
  };
}

export async function listPayments(query: PaymentListQuery) {
  const { page, limit, invoiceId } = query;
  const skip = (page - 1) * limit;
  const where = invoiceId ? { invoiceId } : {};

  const [items, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: {
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            patient: { select: { name: true, patientNumber: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.payment.count({ where }),
  ]);

  return { items: items.map(formatPayment), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function createPayment(input: CreatePaymentInput, collectedById: string, idempotencyKey?: string) {
  if (idempotencyKey) {
    const existing = await prisma.payment.findUnique({ where: { idempotencyKey } });
    if (existing) return formatPayment(existing);
  }

  const invoice = await prisma.invoice.findUnique({
    where: { id: input.invoiceId },
    include: { payments: true },
  });
  if (!invoice) throw new AppError(404, 'NOT_FOUND', 'Invoice not found');
  if (invoice.status === 'VOID' || invoice.status === 'PAID') {
    throw new AppError(400, 'INVALID_INVOICE', 'Invoice cannot accept payments');
  }

  const paidTotal = sumMoney(invoice.payments.map((p) => Number(p.amount)));
  const balanceDue = toMoney(Number(invoice.grandTotal) - paidTotal);

  if (input.amount > balanceDue) {
    throw new AppError(400, 'OVERPAYMENT', `Payment exceeds balance due (${balanceDue})`);
  }

  const receiptNumber = await nextDocumentNumber('PAYMENT');
  const newBalance = toMoney(balanceDue - input.amount);
  const newPaidTotal = paidTotal + input.amount;
  const status = deriveInvoiceStatus(newBalance, Number(invoice.grandTotal), newPaidTotal);

  const payment = await prisma.$transaction(async (tx) => {
    const p = await tx.payment.create({
      data: {
        invoiceId: input.invoiceId,
        amount: input.amount,
        method: input.method,
        reference: input.reference,
        receiptNumber,
        collectedById,
        idempotencyKey,
      },
    });
    await tx.invoice.update({
      where: { id: input.invoiceId },
      data: { balanceDue: newBalance, status },
    });
    return p;
  });

  return formatPayment(payment);
}

export async function getOutstanding() {
  const invoices = await prisma.invoice.findMany({
    where: { status: { in: ['ISSUED', 'PARTIALLY_PAID'] }, balanceDue: { gt: 0 } },
    include: { patient: { select: { id: true, name: true, patientNumber: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return invoices.map((inv) => ({
    invoiceId: inv.id,
    invoiceNumber: inv.invoiceNumber,
    patient: inv.patient,
    grandTotal: Number(inv.grandTotal),
    balanceDue: Number(inv.balanceDue),
    status: inv.status,
    createdAt: inv.createdAt.toISOString(),
  }));
}

export async function getDailySummary(dateStr?: string) {
  const date = dateStr ? new Date(dateStr) : new Date();
  const start = new Date(date.toISOString().slice(0, 10));
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const payments = await prisma.payment.findMany({
    where: { createdAt: { gte: start, lt: end } },
  });

  const byMethod: Record<string, number> = {};
  for (const p of payments) {
    byMethod[p.method] = (byMethod[p.method] ?? 0) + Number(p.amount);
  }

  return {
    date: start.toISOString().slice(0, 10),
    totalCollected: sumMoney(payments.map((p) => Number(p.amount))),
    paymentCount: payments.length,
    byMethod,
  };
}

export async function createRefund(input: CreateRefundInput, requestedById: string) {
  const payment = await prisma.payment.findUnique({ where: { id: input.paymentId } });
  if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment not found');
  if (input.amount > Number(payment.amount)) {
    throw new AppError(400, 'INVALID_AMOUNT', 'Refund exceeds payment amount');
  }

  const refund = await prisma.refund.create({
    data: {
      paymentId: input.paymentId,
      amount: input.amount,
      reason: input.reason,
      requestedById,
    },
  });

  return {
    id: refund.id,
    status: refund.status,
    amount: Number(refund.amount),
    createdAt: refund.createdAt.toISOString(),
  };
}

export async function approveRefund(id: string, approvedById: string) {
  const refund = await prisma.refund.findUnique({
    where: { id },
    include: { payment: { include: { invoice: { include: { payments: true } } } } },
  });
  if (!refund) throw new AppError(404, 'NOT_FOUND', 'Refund not found');
  if (refund.status !== 'PENDING') throw new AppError(400, 'INVALID_STATUS', 'Refund is not pending');

  const invoice = refund.payment.invoice;
  const paidTotal = sumMoney(invoice.payments.map((p) => Number(p.amount))) - Number(refund.amount);
  const balanceDue = toMoney(Number(invoice.grandTotal) - paidTotal);
  const status = deriveInvoiceStatus(balanceDue, Number(invoice.grandTotal), paidTotal);

  await prisma.$transaction([
    prisma.refund.update({
      where: { id },
      data: { status: 'APPROVED', approvedById, approvedAt: new Date() },
    }),
    prisma.invoice.update({
      where: { id: invoice.id },
      data: { balanceDue, status },
    }),
  ]);

  return { message: 'Refund approved' };
}
