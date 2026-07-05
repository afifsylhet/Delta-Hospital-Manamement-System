import { prisma } from '@delta-hms/database';
import type { CashBookQuery, ClosePeriodInput, ProfitLossQuery } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { sumMoney } from '../../utils/money.js';

async function aggregateForDate(dateStr: string) {
  const start = new Date(dateStr);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const [payments, expenses, incomeRecords] = await Promise.all([
    prisma.payment.findMany({ where: { createdAt: { gte: start, lt: end } } }),
    prisma.expense.findMany({ where: { date: start, deletedAt: null } }),
    prisma.incomeRecord.findMany({ where: { date: start } }),
  ]);

  const cashIn = sumMoney(payments.map((p) => Number(p.amount)));
  const expenseTotal = sumMoney(expenses.map((e) => Number(e.amount)));
  const incomeTotal = sumMoney(incomeRecords.map((i) => Number(i.amount)));

  return { cashIn, expenseTotal, incomeTotal, paymentCount: payments.length, expenseCount: expenses.length };
}

export async function getCashBook(query: CashBookQuery) {
  const dateStr = query.date ?? new Date().toISOString().slice(0, 10);
  const agg = await aggregateForDate(dateStr);

  let book = await prisma.dailyCashBook.findUnique({ where: { date: new Date(dateStr) } });
  if (!book) {
    book = await prisma.dailyCashBook.create({
      data: {
        date: new Date(dateStr),
        totalIncome: agg.cashIn,
        totalExpense: agg.expenseTotal,
        closingBalance: agg.cashIn - agg.expenseTotal,
      },
    });
  }

  return {
    date: dateStr,
    openingBalance: Number(book.openingBalance),
    totalIncome: agg.cashIn,
    totalExpense: agg.expenseTotal,
    closingBalance: Number(book.openingBalance) + agg.cashIn - agg.expenseTotal,
    isClosed: book.isClosed,
    paymentCount: agg.paymentCount,
    expenseCount: agg.expenseCount,
  };
}

export async function closeCashBookDay(dateStr: string) {
  const book = await getCashBook({ date: dateStr });
  await prisma.dailyCashBook.upsert({
    where: { date: new Date(dateStr) },
    create: {
      date: new Date(dateStr),
      totalIncome: book.totalIncome,
      totalExpense: book.totalExpense,
      closingBalance: book.closingBalance,
      isClosed: true,
      closedAt: new Date(),
    },
    update: {
      totalIncome: book.totalIncome,
      totalExpense: book.totalExpense,
      closingBalance: book.closingBalance,
      isClosed: true,
      closedAt: new Date(),
    },
  });
  return { message: 'Day closed', ...book, isClosed: true };
}

export async function getReceivables() {
  const invoices = await prisma.invoice.findMany({
    where: { status: { in: ['ISSUED', 'PARTIALLY_PAID'] }, balanceDue: { gt: 0 } },
    include: { patient: { select: { name: true, patientNumber: true } } },
  });

  const now = Date.now();
  const buckets = { current: 0, days30: 0, days60: 0, days90: 0, over90: 0 };
  const items = invoices.map((inv) => {
    const days = Math.floor((now - inv.createdAt.getTime()) / 86400000);
    const due = Number(inv.balanceDue);
    if (days <= 30) buckets.current += due;
    else if (days <= 60) buckets.days30 += due;
    else if (days <= 90) buckets.days60 += due;
    else if (days <= 120) buckets.days90 += due;
    else buckets.over90 += due;
    return {
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      patient: inv.patient,
      balanceDue: due,
      daysOutstanding: days,
      createdAt: inv.createdAt.toISOString(),
    };
  });

  return {
    totalOutstanding: sumMoney(items.map((i) => i.balanceDue)),
    aging: buckets,
    items,
  };
}

export async function getProfitLoss(query: ProfitLossQuery) {
  const incomeWhere = query.from || query.to
    ? { date: { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lte: new Date(query.to) } : {}) } }
    : {};
  const expenseWhere = {
    deletedAt: null,
    ...(query.from || query.to
      ? { date: { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lte: new Date(query.to) } : {}) } }
      : {}),
  };

  const [income, expenses] = await Promise.all([
    prisma.incomeRecord.findMany({ where: incomeWhere }),
    prisma.expense.findMany({ where: expenseWhere }),
  ]);

  const totalIncome = sumMoney(income.map((i) => Number(i.amount)));
  const totalExpenses = sumMoney(expenses.map((e) => Number(e.amount)));

  return {
    totalIncome,
    totalExpenses,
    netProfit: sumMoney([totalIncome, -totalExpenses]),
    incomeCount: income.length,
    expenseCount: expenses.length,
  };
}

export async function closePeriod(input: ClosePeriodInput, closedById: string) {
  const existing = await prisma.accountingPeriod.findUnique({
    where: { year_month: { year: input.year, month: input.month } },
  });
  if (existing?.status === 'CLOSED') {
    throw new AppError(400, 'ALREADY_CLOSED', 'Period is already closed');
  }

  await prisma.accountingPeriod.upsert({
    where: { year_month: { year: input.year, month: input.month } },
    create: { year: input.year, month: input.month, status: 'CLOSED', closedAt: new Date(), closedById },
    update: { status: 'CLOSED', closedAt: new Date(), closedById },
  });

  return { message: 'Period closed', year: input.year, month: input.month };
}
