import { z } from 'zod';

export const fileEntityTypeSchema = z.enum([
  'PATIENT',
  'LAB_ORDER',
  'EXPENSE',
  'INSURANCE_CLAIM',
  'GENERAL',
]);

export type FileEntityType = z.infer<typeof fileEntityTypeSchema>;

export const fileUploadFieldsSchema = z.object({
  entityType: fileEntityTypeSchema.optional().default('GENERAL'),
  entityId: z.string().min(1).optional(),
});

export const fileResponseSchema = z.object({
  id: z.string(),
  originalName: z.string(),
  mimeType: z.string(),
  size: z.number().int().positive(),
  entityType: fileEntityTypeSchema,
  entityId: z.string().nullable(),
  uploadedById: z.string(),
  createdAt: z.string(),
  downloadUrl: z.string(),
  expiresAt: z.string(),
});

export type FileResponse = z.infer<typeof fileResponseSchema>;
