import { z } from 'zod';
import { paymentMethodSchema } from './invoices.js';

export const createWithdrawalSchema = z.object({
  amount: z.number().min(0.01),
  withdrawalDate: z.string().date(),
  recipientName: z.string().min(1).max(200),
  paymentMethod: paymentMethodSchema,
  notes: z.string().max(500).optional().nullable(),
});

export const createSalaryDisbursementSchema = z.object({
  staffUserId: z.string().min(1),
  payPeriodMonth: z.number().int().min(1).max(12),
  payPeriodYear: z.number().int().min(2020).max(2100),
  grossAmount: z.number().min(0.01),
  deductions: z.number().min(0).optional().default(0),
  paymentDate: z.string().date(),
  paymentMethod: paymentMethodSchema,
  notes: z.string().max(500).optional().nullable(),
}).superRefine((data, ctx) => {
  const net = data.grossAmount - (data.deductions ?? 0);
  if (net < 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Net amount cannot be negative', path: ['deductions'] });
  }
});

export const profitTransactionQuerySchema = z.object({
  type: z.enum(['WITHDRAWAL', 'SALARY']).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateWithdrawalInput = z.infer<typeof createWithdrawalSchema>;
export type CreateSalaryDisbursementInput = z.infer<typeof createSalaryDisbursementSchema>;
export type ProfitTransactionQuery = z.infer<typeof profitTransactionQuerySchema>;
