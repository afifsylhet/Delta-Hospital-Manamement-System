import { z } from 'zod';

export const bedStatusSchema = z.enum(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'RESERVED']);
export const admissionStatusSchema = z.enum(['ADMITTED', 'TRANSFERRED', 'DISCHARGED']);

export const createAdmissionSchema = z.object({
  patientId: z.string().min(1),
  bedId: z.string().min(1),
  doctorId: z.string().min(1),
  admittedAt: z.string().datetime().optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export const transferAdmissionSchema = z.object({
  bedId: z.string().min(1),
  notes: z.string().max(1000).optional().nullable(),
});

export const dischargeAdmissionSchema = z.object({
  dischargeNotes: z.string().max(2000).optional().nullable(),
});

export const admissionListQuerySchema = z.object({
  patientId: z.string().optional(),
  status: admissionStatusSchema.optional(),
  wardId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const bedAvailabilityQuerySchema = z.object({
  wardId: z.string().optional(),
  type: z.string().optional(),
});

export type CreateAdmissionInput = z.infer<typeof createAdmissionSchema>;
export type TransferAdmissionInput = z.infer<typeof transferAdmissionSchema>;
export type DischargeAdmissionInput = z.infer<typeof dischargeAdmissionSchema>;
export type AdmissionListQuery = z.infer<typeof admissionListQuerySchema>;
export type BedAvailabilityQuery = z.infer<typeof bedAvailabilityQuerySchema>;
