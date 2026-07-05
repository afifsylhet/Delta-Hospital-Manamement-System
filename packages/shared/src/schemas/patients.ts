import { z } from 'zod';
import { genderSchema } from './staff.js';

export const bloodGroupSchema = z.enum([
  'A_POSITIVE',
  'A_NEGATIVE',
  'B_POSITIVE',
  'B_NEGATIVE',
  'AB_POSITIVE',
  'AB_NEGATIVE',
  'O_POSITIVE',
  'O_NEGATIVE',
  'UNKNOWN',
]);

export const patientTypeSchema = z.enum(['OUTPATIENT', 'INPATIENT']);
export const patientStatusSchema = z.enum(['ACTIVE', 'ARCHIVED']);

const patientDemographicsBase = {
  name: z.string().min(2).max(100),
  phone: z.string().min(1).max(20),
  gender: genderSchema,
  dateOfBirth: z.string().date().optional().nullable(),
  age: z.number().int().min(0).max(150).optional().nullable(),
  bloodGroup: bloodGroupSchema.optional().nullable(),
  type: patientTypeSchema.optional().default('OUTPATIENT'),
  address: z.string().max(500).optional().nullable(),
  emergencyContactName: z.string().max(100).optional().nullable(),
  emergencyContactPhone: z.string().max(20).optional().nullable(),
  emergencyContactRelation: z.string().max(50).optional().nullable(),
  idProofType: z.string().max(50).optional().nullable(),
  idProofNumber: z.string().max(50).optional().nullable(),
  allergies: z.array(z.string()).optional().default([]),
  chronicConditions: z.array(z.string()).optional().default([]),
};

function requireAgeOrDob<T extends { dateOfBirth?: string | null; age?: number | null }>(
  schema: z.ZodType<T>,
) {
  return schema.superRefine((data, ctx) => {
    if (!data.dateOfBirth && (data.age === undefined || data.age === null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Date of birth or age is required',
        path: ['dateOfBirth'],
      });
    }
  });
}

export const createPatientSchema = requireAgeOrDob(z.object(patientDemographicsBase));

export const updatePatientSchema = z
  .object({
    ...patientDemographicsBase,
    name: z.string().min(2).max(100).optional(),
    phone: z.string().min(1).max(20).optional(),
    gender: genderSchema.optional(),
    status: patientStatusSchema.optional(),
  })
  .partial()
  .superRefine((data, ctx) => {
    if (data.dateOfBirth === null && data.age === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cannot clear both date of birth and age',
        path: ['dateOfBirth'],
      });
    }
  });

export const patientListQuerySchema = z.object({
  q: z.string().optional(),
  type: patientTypeSchema.optional(),
  status: patientStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const patientSearchQuerySchema = z.object({
  q: z.string().min(1),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const patientExportSchema = z.object({
  q: z.string().optional(),
  type: patientTypeSchema.optional(),
  status: patientStatusSchema.optional(),
});

export const patientSchema = z.object({
  id: z.string(),
  patientNumber: z.string(),
  name: z.string(),
  phone: z.string(),
  gender: genderSchema,
  dateOfBirth: z.string().nullable(),
  age: z.number().nullable(),
  bloodGroup: bloodGroupSchema.nullable(),
  type: patientTypeSchema,
  status: patientStatusSchema,
  address: z.string().nullable(),
  emergencyContactName: z.string().nullable(),
  emergencyContactPhone: z.string().nullable(),
  emergencyContactRelation: z.string().nullable(),
  idProofType: z.string().nullable(),
  idProofNumber: z.string().nullable(),
  allergies: z.array(z.string()),
  chronicConditions: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type PatientListQuery = z.infer<typeof patientListQuerySchema>;
export type PatientSearchQuery = z.infer<typeof patientSearchQuerySchema>;
export type PatientExportInput = z.infer<typeof patientExportSchema>;
export type Patient = z.infer<typeof patientSchema>;
