import { z } from 'zod';

export const paymentMethodSchema = z.enum([
  'CASH',
  'CARD',
  'BANK_TRANSFER',
  'BKASH',
  'NAGAD',
  'ROCKET',
]);

export const discountTypeSchema = z.enum(['FIXED', 'PERCENTAGE']);

export const invoiceLineInputSchema = z.object({
  categoryId: z.string().min(1),
  itemId: z.string().optional(),
  quantity: z.number().int().min(1).optional().default(1),
  unitPrice: z.number().min(0).optional(),
  lineDiscount: z.number().min(0).optional().default(0),
});

export const invoiceDiscountSchema = z.object({
  type: discountTypeSchema,
  value: z.number().min(0),
  reason: z.string().min(1).max(500),
});

export const initialPaymentSchema = z.object({
  amount: z.number().min(0.01),
  method: paymentMethodSchema,
  reference: z.string().max(100).optional(),
});

export const createInvoiceSchema = z.object({
  patientId: z.string().min(1),
  encounterId: z.string().optional().nullable(),
  lineItems: z.array(invoiceLineInputSchema).min(1),
  discount: invoiceDiscountSchema.optional(),
  initialPayment: initialPaymentSchema.optional(),
});

export const voidInvoiceSchema = z.object({
  reason: z.string().min(1).max(500),
});

export const invoiceListQuerySchema = z.object({
  q: z.string().optional(),
  patientId: z.string().optional(),
  status: z.enum(['DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'VOID']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const invoiceLineSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  billingItemId: z.string().nullable(),
  itemName: z.string(),
  unitPrice: z.number(),
  quantity: z.number(),
  lineDiscount: z.number(),
  taxAmount: z.number(),
  lineTotal: z.number(),
});

export const invoiceSchema = z.object({
  id: z.string(),
  invoiceNumber: z.string(),
  patientId: z.string(),
  encounterId: z.string().nullable(),
  status: z.enum(['DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'VOID']),
  subtotal: z.number(),
  discountTotal: z.number(),
  taxTotal: z.number(),
  grandTotal: z.number(),
  balanceDue: z.number(),
  discountType: discountTypeSchema.nullable(),
  discountValue: z.number().nullable(),
  discountReason: z.string().nullable(),
  patient: z.object({ id: z.string(), patientNumber: z.string(), name: z.string() }).optional(),
  lineItems: z.array(invoiceLineSchema).optional(),
  paidTotal: z.number().optional(),
  createdAt: z.string(),
  issuedAt: z.string().nullable(),
});

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type VoidInvoiceInput = z.infer<typeof voidInvoiceSchema>;
export type InvoiceListQuery = z.infer<typeof invoiceListQuerySchema>;
export type Invoice = z.infer<typeof invoiceSchema>;
