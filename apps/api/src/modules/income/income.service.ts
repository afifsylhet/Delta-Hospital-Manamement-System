import { prisma, type Prisma } from '@delta-hms/database';
import type { CreateManualIncomeInput, IncomeListQuery } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { sumMoney } from '../../utils/money.js';

function formatIncome(record: {
  id: string;
  sourceType: string;
  amount: Prisma.Decimal;
  date: Date;
  description: string | null;
  createdAt: Date;
  category?: { id: string; name: string; code: string };
}) {
  return {
    id: record.id,
    sourceType: record.sourceType,
    amount: Number(record.amount),
    date: record.date.toISOString().slice(0, 10),
    description: record.description,
    category: record.category,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function listIncome(query: IncomeListQuery) {
  const { page, limit, sourceType, categoryId, from, to } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.IncomeRecordWhereInput = {
    ...(sourceType ? { sourceType } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(from || to
      ? {
          date: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.incomeRecord.findMany({
      where,
      include: { category: { select: { id: true, name: true, code: true } } },
      orderBy: { date: 'desc' },
      skip,
      take: limit,
    }),
    prisma.incomeRecord.count({ where }),
  ]);

  return { items: items.map(formatIncome), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function createManualIncome(input: CreateManualIncomeInput, createdById: string) {
  const category = await prisma.billingCategory.findFirst({
    where: { id: input.categoryId, deletedAt: null, type: 'INCOME' },
  });
  if (!category) throw new AppError(400, 'INVALID_CATEGORY', 'Income category not found');

  const record = await prisma.incomeRecord.create({
    data: {
      sourceType: 'MANUAL',
      categoryId: input.categoryId,
      amount: input.amount,
      date: new Date(input.date),
      description: input.description,
      createdById,
    },
    include: { category: { select: { id: true, name: true, code: true } } },
  });

  return formatIncome(record);
}

export async function getIncomeSummary(from?: string, to?: string) {
  const where: Prisma.IncomeRecordWhereInput = {
    ...(from || to
      ? {
          date: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          },
        }
      : {}),
  };

  const records = await prisma.incomeRecord.findMany({ where });
  const total = sumMoney(records.map((r) => Number(r.amount)));
  const bySource = {
    INVOICE: sumMoney(records.filter((r) => r.sourceType === 'INVOICE').map((r) => Number(r.amount))),
    MANUAL: sumMoney(records.filter((r) => r.sourceType === 'MANUAL').map((r) => Number(r.amount))),
  };

  return { total, bySource, count: records.length };
}
