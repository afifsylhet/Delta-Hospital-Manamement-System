import { prisma, type Prisma } from '@delta-hms/database';
import type { CreateMedicineInput, CreateSupplierInput, MedicineListQuery, StockAdjustInput, StockInInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { logger } from '../../utils/logger.js';

export async function listMedicines(query: MedicineListQuery) {
  const { page, limit, q, activeOnly } = query;
  const skip = (page - 1) * limit;
  const where: Prisma.MedicineWhereInput = {
    deletedAt: null,
    ...(activeOnly ? { isActive: true } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { genericName: { contains: q, mode: 'insensitive' } }] } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.medicine.findMany({
      where,
      include: { batches: { where: { quantity: { gt: 0 } }, orderBy: { expiryDate: 'asc' } } },
      orderBy: { name: 'asc' },
      skip,
      take: limit,
    }),
    prisma.medicine.count({ where }),
  ]);
  return {
    items: items.map((m) => ({
      id: m.id,
      name: m.name,
      genericName: m.genericName,
      strength: m.strength,
      form: m.form,
      manufacturer: m.manufacturer,
      isActive: m.isActive,
      stockQty: m.batches.reduce((s, b) => s + b.quantity, 0),
      createdAt: m.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function createMedicine(input: CreateMedicineInput) {
  const medicine = await prisma.medicine.create({ data: input });
  return { id: medicine.id, name: medicine.name, isActive: medicine.isActive };
}

export async function getMedicineBatches(medicineId: string) {
  const medicine = await prisma.medicine.findFirst({ where: { id: medicineId, deletedAt: null } });
  if (!medicine) throw new AppError(404, 'NOT_FOUND', 'Medicine not found');
  const batches = await prisma.medicineBatch.findMany({
    where: { medicineId },
    include: { supplier: { select: { id: true, name: true } } },
    orderBy: { expiryDate: 'asc' },
  });
  return batches.map((b) => ({
    id: b.id,
    batchNumber: b.batchNumber,
    expiryDate: b.expiryDate.toISOString().slice(0, 10),
    quantity: b.quantity,
    purchasePrice: Number(b.purchasePrice),
    salePrice: Number(b.salePrice),
    supplier: b.supplier,
  }));
}

export async function stockIn(medicineId: string, input: StockInInput, userId: string) {
  const medicine = await prisma.medicine.findFirst({ where: { id: medicineId, deletedAt: null } });
  if (!medicine) throw new AppError(404, 'NOT_FOUND', 'Medicine not found');

  const batch = await prisma.$transaction(async (tx) => {
    const b = await tx.medicineBatch.upsert({
      where: { medicineId_batchNumber: { medicineId, batchNumber: input.batchNumber } },
      create: {
        medicineId,
        batchNumber: input.batchNumber,
        expiryDate: new Date(input.expiryDate),
        quantity: input.quantity,
        purchasePrice: input.purchasePrice ?? 0,
        salePrice: input.salePrice ?? 0,
        supplierId: input.supplierId,
      },
      update: { quantity: { increment: input.quantity } },
    });
    await tx.stockMovement.create({
      data: { batchId: b.id, type: 'IN', quantity: input.quantity, reason: 'Stock in', createdById: userId },
    });
    return b;
  });

  logger.info({ medicineId, batchId: batch.id }, 'Stock in recorded');
  return { batchId: batch.id, quantity: batch.quantity };
}

export async function adjustStock(input: StockAdjustInput, userId: string) {
  const batch = await prisma.medicineBatch.findUnique({ where: { id: input.batchId } });
  if (!batch) throw new AppError(404, 'NOT_FOUND', 'Batch not found');
  const newQty = batch.quantity + input.quantity;
  if (newQty < 0) throw new AppError(400, 'INSUFFICIENT_STOCK', 'Adjustment would result in negative stock');

  await prisma.$transaction([
    prisma.medicineBatch.update({ where: { id: input.batchId }, data: { quantity: newQty } }),
    prisma.stockMovement.create({
      data: { batchId: input.batchId, type: 'ADJUSTMENT', quantity: input.quantity, reason: input.reason, createdById: userId },
    }),
  ]);
  return { batchId: input.batchId, quantity: newQty };
}

export async function deductStockFEFO(
  medicineId: string,
  quantity: number,
  userId: string,
  referenceType: string,
  referenceId: string,
) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const batches = await prisma.medicineBatch.findMany({
    where: { medicineId, quantity: { gt: 0 }, expiryDate: { gte: today } },
    orderBy: { expiryDate: 'asc' },
  });

  let remaining = quantity;
  const deductions: { batchId: string; qty: number }[] = [];

  for (const batch of batches) {
    if (remaining <= 0) break;
    const take = Math.min(batch.quantity, remaining);
    deductions.push({ batchId: batch.id, qty: take });
    remaining -= take;
  }

  if (remaining > 0) {
    throw new AppError(400, 'INSUFFICIENT_STOCK', 'Not enough non-expired stock available');
  }

  await prisma.$transaction(async (tx) => {
    for (const d of deductions) {
      await tx.medicineBatch.update({ where: { id: d.batchId }, data: { quantity: { decrement: d.qty } } });
      await tx.stockMovement.create({
        data: {
          batchId: d.batchId,
          type: 'OUT',
          quantity: d.qty,
          reason: 'Dispense',
          referenceType,
          referenceId,
          createdById: userId,
        },
      });
    }
  });
}

export async function listSuppliers() {
  const items = await prisma.supplier.findMany({ where: { deletedAt: null }, orderBy: { name: 'asc' } });
  return items.map((s) => ({ id: s.id, name: s.name, phone: s.phone, email: s.email }));
}

export async function createSupplier(input: CreateSupplierInput) {
  const s = await prisma.supplier.create({ data: input });
  return { id: s.id, name: s.name };
}

export async function getPharmacyAlerts() {
  const settings = await prisma.hospitalSettings.findUnique({ where: { id: 'singleton' } });
  const warningDays = settings?.expiryWarningDays ?? 30;
  const lowThreshold = settings?.lowStockThreshold ?? 10;
  const warnDate = new Date();
  warnDate.setDate(warnDate.getDate() + warningDays);

  const batches = await prisma.medicineBatch.findMany({
    where: { quantity: { gt: 0 } },
    include: { medicine: { select: { id: true, name: true } } },
    orderBy: { expiryDate: 'asc' },
  });

  const expiring = batches.filter((b) => b.expiryDate <= warnDate);
  const medicines = await prisma.medicine.findMany({
    where: { deletedAt: null, isActive: true },
    include: { batches: { where: { quantity: { gt: 0 } } } },
  });
  const lowStock = medicines
    .map((m) => ({ medicine: m, total: m.batches.reduce((s, b) => s + b.quantity, 0) }))
    .filter((m) => m.total <= lowThreshold);

  return {
    expiring: expiring.map((b) => ({
      medicine: b.medicine.name,
      batchNumber: b.batchNumber,
      expiryDate: b.expiryDate.toISOString().slice(0, 10),
      quantity: b.quantity,
    })),
    lowStock: lowStock.map((m) => ({ medicineId: m.medicine.id, name: m.medicine.name, quantity: m.total })),
  };
}
