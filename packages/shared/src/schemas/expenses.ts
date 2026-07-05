import { z } from 'zod';

export const createExpenseSchema = z.object({
  categoryId: z.string().min(1),
  amount: z.number().min(0.01),
  paidTo: z.string().min(1).max(200),
  date: z.string().date(),
  remarks: z.string().max(500).optional().nullable(),
});

export const updateExpenseSchema = createExpenseSchema.partial();

export const expenseListQuerySchema = z.object({
  q: z.string().optional(),
  categoryId: z.string().optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const expenseSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  amount: z.number(),
  paidTo: z.string(),
  voucherNumber: z.string(),
  date: z.string(),
  remarks: z.string().nullable(),
  category: z.object({ id: z.string(), name: z.string(), code: z.string() }).optional(),
  createdAt: z.string(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type ExpenseListQuery = z.infer<typeof expenseListQuerySchema>;
export type Expense = z.infer<typeof expenseSchema>;
