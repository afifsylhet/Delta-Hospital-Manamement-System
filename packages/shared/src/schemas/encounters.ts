import { z } from 'zod';

export const encounterTypeSchema = z.enum(['OPD', 'IPD', 'EMERGENCY']);
export const encounterStatusSchema = z.enum(['IN_PROGRESS', 'COMPLETED', 'SIGNED']);
export const clinicalNoteTypeSchema = z.enum([
  'SUBJECTIVE',
  'OBJECTIVE',
  'ASSESSMENT',
  'PLAN',
  'GENERAL',
]);
export const diagnosisTypeSchema = z.enum(['PRIMARY', 'SECONDARY']);

export const createEncounterSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  departmentId: z.string().min(1),
  type: encounterTypeSchema.optional().default('OPD'),
  chiefComplaint: z.string().max(1000).optional().nullable(),
});

export const updateEncounterSchema = z.object({
  type: encounterTypeSchema.optional(),
  status: encounterStatusSchema.optional(),
  chiefComplaint: z.string().max(1000).optional().nullable(),
});

export const encounterListQuerySchema = z.object({
  q: z.string().optional(),
  patientId: z.string().optional(),
  doctorId: z.string().optional(),
  status: encounterStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const vitalSignSchema = z.object({
  bpSystolic: z.number().int().min(50).max(300).optional().nullable(),
  bpDiastolic: z.number().int().min(30).max(200).optional().nullable(),
  pulse: z.number().int().min(30).max(250).optional().nullable(),
  temperature: z.number().min(30).max(45).optional().nullable(),
  weight: z.number().min(0).max(500).optional().nullable(),
  height: z.number().min(0).max(300).optional().nullable(),
  spO2: z.number().int().min(0).max(100).optional().nullable(),
});

export const createClinicalNoteSchema = z.object({
  type: clinicalNoteTypeSchema.optional().default('GENERAL'),
  content: z.string().min(1).max(10000),
  isPrivate: z.boolean().optional().default(false),
});

export const createDiagnosisSchema = z.object({
  code: z.string().max(20).optional().nullable(),
  description: z.string().min(1).max(500),
  type: diagnosisTypeSchema.optional().default('PRIMARY'),
});

export const encounterSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  doctorId: z.string(),
  departmentId: z.string(),
  type: encounterTypeSchema,
  status: encounterStatusSchema,
  chiefComplaint: z.string().nullable(),
  signedAt: z.string().nullable(),
  signedById: z.string().nullable(),
  patient: z.object({ id: z.string(), patientNumber: z.string(), name: z.string() }).optional(),
  doctor: z.object({ id: z.string(), name: z.string() }).optional(),
  department: z.object({ id: z.string(), name: z.string(), code: z.string() }).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CreateEncounterInput = z.infer<typeof createEncounterSchema>;
export type UpdateEncounterInput = z.infer<typeof updateEncounterSchema>;
export type EncounterListQuery = z.infer<typeof encounterListQuerySchema>;
export type VitalSignInput = z.infer<typeof vitalSignSchema>;
export type CreateClinicalNoteInput = z.infer<typeof createClinicalNoteSchema>;
export type CreateDiagnosisInput = z.infer<typeof createDiagnosisSchema>;
export type Encounter = z.infer<typeof encounterSchema>;
