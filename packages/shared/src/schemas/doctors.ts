import { z } from 'zod';

export const revisitPolicySchema = z
  .object({
    type: z.enum(['FREE', 'REDUCED', 'PERCENTAGE']),
    days: z.number().int().min(1).max(365),
    value: z.number().min(0).optional(),
  })
  .optional()
  .nullable();

export const createDoctorSchema = z.object({
  name: z.string().min(1).max(100),
  userId: z.string().optional().nullable(),
  specialty: z.string().max(100).optional().nullable(),
  qualification: z.string().max(200).optional().nullable(),
  registrationNumber: z.string().max(50).optional().nullable(),
  departmentId: z.string().optional().nullable(),
  consultationFee: z.number().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
  revisitPolicy: revisitPolicySchema,
});

export const updateDoctorSchema = createDoctorSchema.partial();

export const doctorListQuerySchema = z.object({
  q: z.string().optional(),
  departmentId: z.string().optional(),
  activeOnly: z
    .preprocess((val) => {
      if (val === undefined || val === null || val === '') return undefined;
      return val === 'true' || val === '1';
    }, z.boolean().optional()),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const doctorSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  name: z.string(),
  specialty: z.string().nullable(),
  qualification: z.string().nullable(),
  registrationNumber: z.string().nullable(),
  departmentId: z.string().nullable(),
  department: z
    .object({ id: z.string(), name: z.string(), code: z.string() })
    .nullable(),
  consultationFee: z.number(),
  isActive: z.boolean(),
  revisitPolicy: revisitPolicySchema,
  encounterCount: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CreateDoctorInput = z.infer<typeof createDoctorSchema>;
export type UpdateDoctorInput = z.infer<typeof updateDoctorSchema>;
export type DoctorListQuery = z.infer<typeof doctorListQuerySchema>;
export type Doctor = z.infer<typeof doctorSchema>;
