import { prisma, type BillingCategoryType, type Prisma } from '@delta-hms/database';
import type { CategoryListQuery, CreateCategoryInput, UpdateCategoryInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { logger } from '../../utils/logger.js';

const categoryInclude = {
  _count: { select: { items: true } },
} satisfies Prisma.BillingCategoryInclude;

function formatCategory(category: {
  id: string;
  type: BillingCategoryType;
  name: string;
  code: string;
  defaultPrice: Prisma.Decimal;
  allowDiscount: boolean;
  maxDiscount: Prisma.Decimal;
  requireRemarks: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count?: { items: number };
}) {
  return {
    id: category.id,
    type: category.type,
    name: category.name,
    code: category.code,
    defaultPrice: Number(category.defaultPrice),
    allowDiscount: category.allowDiscount,
    maxDiscount: Number(category.maxDiscount),
    requireRemarks: category.requireRemarks,
    itemCount: category._count?.items ?? 0,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export async function listCategories(query: CategoryListQuery) {
  const where: Prisma.BillingCategoryWhereInput = {
    deletedAt: null,
    ...(query.type ? { type: query.type } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: 'insensitive' } },
            { code: { contains: query.q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const items = await prisma.billingCategory.findMany({
    where,
    include: categoryInclude,
    orderBy: [{ type: 'asc' }, { name: 'asc' }],
  });

  return items.map(formatCategory);
}

export async function getCategoryById(id: string) {
  const category = await prisma.billingCategory.findFirst({
    where: { id, deletedAt: null },
    include: categoryInclude,
  });
  if (!category) throw new AppError(404, 'NOT_FOUND', 'Category not found');
  return formatCategory(category);
}

export async function createCategory(input: CreateCategoryInput) {
  const code = input.code.toUpperCase();
  const existing = await prisma.billingCategory.findFirst({
    where: { code, deletedAt: null },
  });
  if (existing) throw new AppError(409, 'CODE_EXISTS', 'Category code already exists');

  const category = await prisma.billingCategory.create({
    data: {
      type: input.type,
      name: input.name,
      code,
      defaultPrice: input.defaultPrice ?? 0,
      allowDiscount: input.allowDiscount ?? false,
      maxDiscount: input.maxDiscount ?? 0,
      requireRemarks: input.requireRemarks ?? false,
    },
    include: categoryInclude,
  });

  logger.info({ categoryId: category.id, code }, 'Category created');
  return formatCategory(category);
}

export async function updateCategory(id: string, input: UpdateCategoryInput) {
  const existing = await prisma.billingCategory.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Category not found');

  if (input.code && input.code.toUpperCase() !== existing.code) {
    const dup = await prisma.billingCategory.findFirst({
      where: { code: input.code.toUpperCase(), deletedAt: null, id: { not: id } },
    });
    if (dup) throw new AppError(409, 'CODE_EXISTS', 'Category code already in use');
  }

  const category = await prisma.billingCategory.update({
    where: { id },
    data: {
      type: input.type,
      name: input.name,
      code: input.code?.toUpperCase(),
      defaultPrice: input.defaultPrice,
      allowDiscount: input.allowDiscount,
      maxDiscount: input.maxDiscount,
      requireRemarks: input.requireRemarks,
    },
    include: categoryInclude,
  });

  return formatCategory(category);
}

export async function deleteCategory(id: string) {
  const category = await prisma.billingCategory.findFirst({
    where: { id, deletedAt: null },
    include: { _count: { select: { items: true } } },
  });
  if (!category) throw new AppError(404, 'NOT_FOUND', 'Category not found');

  await prisma.billingCategory.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return { message: 'Category deleted' };
}
