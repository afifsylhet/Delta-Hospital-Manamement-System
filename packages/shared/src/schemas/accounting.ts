import { z } from 'zod';

export const cashBookQuerySchema = z.object({
  date: z.string().date().optional(),
});

export const closePeriodSchema = z.object({
  year: z.number().int().min(2020).max(2100),
  month: z.number().int().min(1).max(12),
});

export const profitLossQuerySchema = z.object({
  from: z.string().date().optional(),
  to: z.string().date().optional(),
});

export type CashBookQuery = z.infer<typeof cashBookQuerySchema>;
export type ClosePeriodInput = z.infer<typeof closePeriodSchema>;
export type ProfitLossQuery = z.infer<typeof profitLossQuerySchema>;
