import { z } from 'zod';

export const printDocumentTypeSchema = z.enum([
  'invoice',
  'payment',
  'expense',
  'lab-order',
  'imaging-order',
  'prescription',
  'patient',
  'admission',
  'report',
]);

export type PrintDocumentType = z.infer<typeof printDocumentTypeSchema>;

export const developerFooterSchema = z.object({
  website: z.string().nullable(),
  email: z.string().nullable(),
  locked: z.boolean(),
});

export const printDocumentResponseSchema = z.object({
  documentType: printDocumentTypeSchema,
  generatedAt: z.string(),
  hospital: z
    .object({
      name: z.string(),
      address: z.string().nullable(),
      phone: z.string().nullable(),
      email: z.string().nullable(),
      logoUrl: z.string().nullable(),
    })
    .nullable(),
  developerFooter: developerFooterSchema,
  qrPayload: z.record(z.unknown()).optional(),
  document: z.unknown(),
});

export type PrintDocumentResponse = z.infer<typeof printDocumentResponseSchema>;
