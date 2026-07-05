import { z } from 'zod';
import { paymentMethodSchema } from './invoices.js';

export const createPaymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.number().min(0.01),
  method: paymentMethodSchema,
  reference: z.string().max(100).optional(),
});

export const paymentListQuerySchema = z.object({
  invoiceId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createRefundSchema = z.object({
  paymentId: z.string().min(1),
  amount: z.number().min(0.01),
  reason: z.string().min(1).max(500),
});

export const paymentSchema = z.object({
  id: z.string(),
  invoiceId: z.string(),
  amount: z.number(),
  method: paymentMethodSchema,
  reference: z.string().nullable(),
  receiptNumber: z.string(),
  createdAt: z.string(),
  invoice: z
    .object({
      id: z.string(),
      invoiceNumber: z.string(),
      patient: z.object({ name: z.string(), patientNumber: z.string() }),
    })
    .optional(),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type PaymentListQuery = z.infer<typeof paymentListQuerySchema>;
export type CreateRefundInput = z.infer<typeof createRefundSchema>;
export type Payment = z.infer<typeof paymentSchema>;
