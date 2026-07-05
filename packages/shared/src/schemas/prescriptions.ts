import { z } from 'zod';

export const prescriptionStatusSchema = z.enum(['DRAFT', 'ACTIVE', 'DISPENSED', 'CANCELLED']);

export const prescriptionItemInputSchema = z.object({
  medicineId: z.string().optional().nullable(),
  medicineName: z.string().min(1).max(200),
  dosage: z.string().max(100).optional().nullable(),
  frequency: z.string().max(100).optional().nullable(),
  duration: z.string().max(100).optional().nullable(),
  instructions: z.string().max(500).optional().nullable(),
  quantity: z.number().int().min(1).optional().default(1),
});

export const createPrescriptionSchema = z.object({
  encounterId: z.string().min(1),
  notes: z.string().max(1000).optional().nullable(),
  items: z.array(prescriptionItemInputSchema).min(1),
});

export const dispensePrescriptionSchema = z.object({
  items: z.array(z.object({
    itemId: z.string().min(1),
    quantity: z.number().int().min(1),
  })).min(1),
});

export const prescriptionListQuerySchema = z.object({
  patientId: z.string().optional(),
  encounterId: z.string().optional(),
  status: prescriptionStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreatePrescriptionInput = z.infer<typeof createPrescriptionSchema>;
export type DispensePrescriptionInput = z.infer<typeof dispensePrescriptionSchema>;
export type PrescriptionListQuery = z.infer<typeof prescriptionListQuerySchema>;
