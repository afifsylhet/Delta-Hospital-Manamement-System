import { prisma } from '@delta-hms/database';
import type { CreateInvoiceInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { sumMoney, toMoney } from '../../utils/money.js';

export interface CalculatedLineItem {
  categoryId: string;
  billingItemId: string | null;
  itemName: string;
  unitPrice: number;
  quantity: number;
  lineDiscount: number;
  lineSubtotal: number;
  taxAmount: number;
  lineTotal: number;
  snapshot: {
    categoryCode: string;
    categoryName: string;
    allowDiscount: boolean;
    maxDiscount: number;
  };
}

export interface InvoiceCalculation {
  lineItems: CalculatedLineItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
}

export async function calculateInvoice(input: CreateInvoiceInput): Promise<InvoiceCalculation> {
  const settings = await prisma.hospitalSettings.findUnique({ where: { id: 'singleton' } });
  const taxPercent = toMoney(settings?.taxPercent ?? 0);

  const categoryIds = [...new Set(input.lineItems.map((l) => l.categoryId))];
  const categories = await prisma.billingCategory.findMany({
    where: { id: { in: categoryIds }, deletedAt: null, type: 'INCOME' },
  });
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const itemIds = input.lineItems.map((l) => l.itemId).filter(Boolean) as string[];
  const billingItems =
    itemIds.length > 0
      ? await prisma.billingItem.findMany({ where: { id: { in: itemIds }, deletedAt: null } })
      : [];
  const itemMap = new Map(billingItems.map((i) => [i.id, i]));

  const calculatedLines: CalculatedLineItem[] = [];

  for (const line of input.lineItems) {
    const category = categoryMap.get(line.categoryId);
    if (!category) {
      throw new AppError(400, 'INVALID_CATEGORY', `Category ${line.categoryId} not found`);
    }

    const billingItem = line.itemId ? itemMap.get(line.itemId) : null;
    const unitPrice = toMoney(line.unitPrice ?? Number(billingItem?.price ?? category.defaultPrice));
    const quantity = line.quantity ?? 1;
    const lineDiscount = toMoney(line.lineDiscount ?? 0);

    if (lineDiscount > 0 && !category.allowDiscount) {
      throw new AppError(400, 'DISCOUNT_NOT_ALLOWED', `Discount not allowed on ${category.name}`);
    }

    const lineSubtotal = toMoney(unitPrice * quantity - lineDiscount);
    if (lineSubtotal < 0) {
      throw new AppError(400, 'INVALID_LINE', 'Line total cannot be negative');
    }

    calculatedLines.push({
      categoryId: category.id,
      billingItemId: billingItem?.id ?? null,
      itemName: billingItem?.name ?? category.name,
      unitPrice,
      quantity,
      lineDiscount,
      lineSubtotal,
      taxAmount: 0,
      lineTotal: lineSubtotal,
      snapshot: {
        categoryCode: category.code,
        categoryName: category.name,
        allowDiscount: category.allowDiscount,
        maxDiscount: Number(category.maxDiscount),
      },
    });
  }

  const subtotal = sumMoney(calculatedLines.map((l) => l.lineSubtotal));

  let discountTotal = 0;
  if (input.discount) {
    if (input.discount.type === 'FIXED') {
      discountTotal = toMoney(input.discount.value);
    } else {
      discountTotal = toMoney((subtotal * input.discount.value) / 100);
    }
    if (discountTotal > subtotal) {
      throw new AppError(400, 'INVALID_DISCOUNT', 'Discount exceeds subtotal');
    }
    if (!input.discount.reason?.trim()) {
      throw new AppError(400, 'DISCOUNT_REASON_REQUIRED', 'Discount reason is required');
    }
  }

  const taxableBase = toMoney(subtotal - discountTotal);
  const taxTotal = toMoney((taxableBase * taxPercent) / 100);
  const grandTotal = toMoney(taxableBase + taxTotal);

  return {
    lineItems: calculatedLines.map((l) => ({
      ...l,
      taxAmount: taxTotal > 0 ? toMoney((l.lineSubtotal / subtotal) * taxTotal) : 0,
      lineTotal: toMoney(l.lineSubtotal + (taxTotal > 0 ? (l.lineSubtotal / subtotal) * taxTotal : 0)),
    })),
    subtotal,
    discountTotal,
    taxTotal,
    grandTotal,
  };
}

export function deriveInvoiceStatus(balanceDue: number, grandTotal: number, paidTotal: number): 'ISSUED' | 'PARTIALLY_PAID' | 'PAID' {
  if (paidTotal <= 0) return 'ISSUED';
  if (balanceDue <= 0) return 'PAID';
  if (paidTotal > 0 && balanceDue > 0) return 'PARTIALLY_PAID';
  return 'ISSUED';
}
