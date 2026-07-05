import { prisma, type Prisma } from '@delta-hms/database';
import type { CreateExpenseInput, ExpenseListQuery, UpdateExpenseInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';

function formatExpense(expense: {
  id: string;
  categoryId: string;
  amount: Prisma.Decimal;
  paidTo: string;
  voucherNumber: string;
  date: Date;
  remarks: string | null;
  createdAt: Date;
  category?: { id: string; name: string; code: string };
}) {
  return {
    id: expense.id,
    categoryId: expense.categoryId,
    amount: Number(expense.amount),
    paidTo: expense.paidTo,
    voucherNumber: expense.voucherNumber,
    date: expense.date.toISOString().slice(0, 10),
    remarks: expense.remarks,
    category: expense.category,
    createdAt: expense.createdAt.toISOString(),
  };
}

export async function listExpenses(query: ExpenseListQuery) {
  const { page, limit, q, categoryId, from, to } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.ExpenseWhereInput = {
    deletedAt: null,
    ...(categoryId ? { categoryId } : {}),
    ...(from || to
      ? {
          date: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { paidTo: { contains: q, mode: 'insensitive' } },
            { voucherNumber: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      include: { category: { select: { id: true, name: true, code: true } } },
      orderBy: { date: 'desc' },
      skip,
      take: limit,
    }),
    prisma.expense.count({ where }),
  ]);

  return { items: items.map(formatExpense), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function createExpense(input: CreateExpenseInput, createdById: string) {
  const category = await prisma.billingCategory.findFirst({
    where: { id: input.categoryId, deletedAt: null, type: 'EXPENSE' },
  });
  if (!category) throw new AppError(400, 'INVALID_CATEGORY', 'Expense category not found');

  const voucherNumber = await nextDocumentNumber('VOUCHER');
  const expense = await prisma.expense.create({
    data: {
      categoryId: input.categoryId,
      amount: input.amount,
      paidTo: input.paidTo,
      voucherNumber,
      date: new Date(input.date),
      remarks: input.remarks,
      createdById,
    },
    include: { category: { select: { id: true, name: true, code: true } } },
  });

  return formatExpense(expense);
}

export async function updateExpense(id: string, input: UpdateExpenseInput) {
  const existing = await prisma.expense.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Expense not found');

  const expense = await prisma.expense.update({
    where: { id },
    data: {
      categoryId: input.categoryId,
      amount: input.amount,
      paidTo: input.paidTo,
      date: input.date ? new Date(input.date) : undefined,
      remarks: input.remarks,
    },
    include: { category: { select: { id: true, name: true, code: true } } },
  });

  return formatExpense(expense);
}

export async function deleteExpense(id: string) {
  const existing = await prisma.expense.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Expense not found');

  await prisma.expense.update({ where: { id }, data: { deletedAt: new Date() } });
  return { message: 'Expense deleted' };
}

export async function getExpenseById(id: string) {
  const expense = await prisma.expense.findFirst({
    where: { id, deletedAt: null },
    include: { category: { select: { id: true, name: true, code: true } } },
  });
  if (!expense) throw new AppError(404, 'NOT_FOUND', 'Expense not found');
  return formatExpense(expense);
}
