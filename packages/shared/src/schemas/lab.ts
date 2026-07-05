import { z } from 'zod';

export const labOrderStatusSchema = z.enum([
  'ORDERED',
  'SAMPLE_COLLECTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]);

export const createLabTestSchema = z.object({
  code: z.string().min(1).max(20).regex(/^[A-Z0-9_]+$/),
  name: z.string().min(1).max(200),
  category: z.string().max(100).optional().nullable(),
  price: z.number().min(0).optional().default(0),
  parameters: z.array(z.object({
    name: z.string().min(1).max(100),
    unit: z.string().max(20).optional().nullable(),
    referenceMin: z.number().optional().nullable(),
    referenceMax: z.number().optional().nullable(),
  })).optional().default([]),
});

export const createLabOrderSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().optional().nullable(),
  encounterId: z.string().optional().nullable(),
  testIds: z.array(z.string().min(1)).min(1),
});

export const updateLabOrderSchema = z.object({
  status: labOrderStatusSchema.optional(),
});

export const labResultInputSchema = z.object({
  orderItemId: z.string().min(1),
  results: z.array(z.object({
    parameterId: z.string().min(1),
    value: z.string().min(1).max(100),
  })).min(1),
});

export const completeLabOrderSchema = z.object({
  conclusion: z.string().max(2000).optional().nullable(),
});

export const labListQuerySchema = z.object({
  patientId: z.string().optional(),
  status: labOrderStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateLabTestInput = z.infer<typeof createLabTestSchema>;
export type CreateLabOrderInput = z.infer<typeof createLabOrderSchema>;
export type UpdateLabOrderInput = z.infer<typeof updateLabOrderSchema>;
export type LabResultInput = z.infer<typeof labResultInputSchema>;
export type CompleteLabOrderInput = z.infer<typeof completeLabOrderSchema>;
export type LabListQuery = z.infer<typeof labListQuerySchema>;
