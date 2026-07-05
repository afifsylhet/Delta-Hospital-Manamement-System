import { z } from 'zod';

export const createMedicineSchema = z.object({
  name: z.string().min(1).max(200),
  genericName: z.string().max(200).optional().nullable(),
  strength: z.string().max(50).optional().nullable(),
  form: z.string().max(50).optional().nullable(),
  manufacturer: z.string().max(200).optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const stockInSchema = z.object({
  batchNumber: z.string().min(1).max(50),
  expiryDate: z.string().date(),
  quantity: z.number().int().min(1),
  purchasePrice: z.number().min(0).optional().default(0),
  salePrice: z.number().min(0).optional().default(0),
  supplierId: z.string().optional().nullable(),
});

export const stockAdjustSchema = z.object({
  batchId: z.string().min(1),
  quantity: z.number().int(),
  reason: z.string().min(1).max(500),
});

export const createSupplierSchema = z.object({
  name: z.string().min(1).max(200),
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email().optional().nullable(),
});

export const medicineListQuerySchema = z.object({
  q: z.string().optional(),
  activeOnly: z
    .preprocess((val) => {
      if (val === undefined || val === null || val === '') return undefined;
      return val === 'true' || val === '1';
    }, z.boolean().optional()),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateMedicineInput = z.infer<typeof createMedicineSchema>;
export type StockInInput = z.infer<typeof stockInSchema>;
export type StockAdjustInput = z.infer<typeof stockAdjustSchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type MedicineListQuery = z.infer<typeof medicineListQuerySchema>;
