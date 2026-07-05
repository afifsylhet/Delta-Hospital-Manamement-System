import { z } from 'zod';

export const createManualIncomeSchema = z.object({
  categoryId: z.string().min(1),
  amount: z.number().min(0.01),
  date: z.string().date(),
  description: z.string().max(500).optional().nullable(),
});

export const incomeListQuerySchema = z.object({
  sourceType: z.enum(['INVOICE', 'MANUAL']).optional(),
  categoryId: z.string().optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const incomeRecordSchema = z.object({
  id: z.string(),
  sourceType: z.enum(['INVOICE', 'MANUAL']),
  amount: z.number(),
  date: z.string(),
  description: z.string().nullable(),
  category: z.object({ id: z.string(), name: z.string(), code: z.string() }).optional(),
  createdAt: z.string(),
});

export type CreateManualIncomeInput = z.infer<typeof createManualIncomeSchema>;
export type IncomeListQuery = z.infer<typeof incomeListQuerySchema>;
export type IncomeRecord = z.infer<typeof incomeRecordSchema>;
