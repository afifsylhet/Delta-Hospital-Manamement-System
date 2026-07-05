import { z } from 'zod';

export const imagingOrderStatusSchema = z.enum([
  'ORDERED',
  'SCHEDULED',
  'COMPLETED',
  'REPORTED',
  'CANCELLED',
]);

export const createImagingStudySchema = z.object({
  code: z.string().min(1).max(20).regex(/^[A-Z0-9_]+$/),
  name: z.string().min(1).max(200),
  modality: z.string().max(50).optional().nullable(),
  price: z.number().min(0).optional().default(0),
});

export const createImagingOrderSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().optional().nullable(),
  encounterId: z.string().optional().nullable(),
  studyId: z.string().min(1),
  scheduledAt: z.string().datetime().optional().nullable(),
});

export const updateImagingOrderSchema = z.object({
  status: imagingOrderStatusSchema.optional(),
  scheduledAt: z.string().datetime().optional().nullable(),
});

export const imagingReportSchema = z.object({
  findings: z.string().max(5000).optional().nullable(),
  impression: z.string().max(2000).optional().nullable(),
});

export const imagingListQuerySchema = z.object({
  patientId: z.string().optional(),
  status: imagingOrderStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateImagingStudyInput = z.infer<typeof createImagingStudySchema>;
export type CreateImagingOrderInput = z.infer<typeof createImagingOrderSchema>;
export type UpdateImagingOrderInput = z.infer<typeof updateImagingOrderSchema>;
export type ImagingReportInput = z.infer<typeof imagingReportSchema>;
export type ImagingListQuery = z.infer<typeof imagingListQuerySchema>;
