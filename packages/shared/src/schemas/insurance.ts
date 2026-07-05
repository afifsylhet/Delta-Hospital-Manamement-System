import { z } from 'zod';

export const insuranceClaimStatusSchema = z.enum([
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'PAID',
]);

export const createInsuranceClaimSchema = z.object({
  patientId: z.string().min(1),
  invoiceId: z.string().min(1),
  providerId: z.string().min(1),
  claimedAmount: z.number().min(0),
  coverageAmount: z.number().min(0).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const updateInsuranceClaimSchema = z.object({
  status: insuranceClaimStatusSchema.optional(),
  approvedAmount: z.number().min(0).optional().nullable(),
  coverageAmount: z.number().min(0).optional().nullable(),
  patientResponsibility: z.number().min(0).optional().nullable(),
  submittedAt: z.string().datetime().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const insuranceClaimListQuerySchema = z.object({
  patientId: z.string().optional(),
  providerId: z.string().optional(),
  status: insuranceClaimStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateInsuranceClaimInput = z.infer<typeof createInsuranceClaimSchema>;
export type UpdateInsuranceClaimInput = z.infer<typeof updateInsuranceClaimSchema>;
export type InsuranceClaimListQuery = z.infer<typeof insuranceClaimListQuerySchema>;
