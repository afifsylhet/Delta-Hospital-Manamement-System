import { z } from 'zod';

export const createDepartmentSchema = z.object({
  name: z.string().min(1).max(100),
  code: z
    .string()
    .min(1)
    .max(20)
    .regex(/^[A-Z0-9_]+$/, 'Code must be uppercase letters, numbers, or underscores'),
  description: z.string().max(500).optional().nullable(),
  headUserId: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const updateDepartmentSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  code: z
    .string()
    .min(1)
    .max(20)
    .regex(/^[A-Z0-9_]+$/, 'Code must be uppercase letters, numbers, or underscores')
    .optional(),
  description: z.string().max(500).optional().nullable(),
  headUserId: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const departmentListQuerySchema = z.object({
  q: z.string().optional(),
  activeOnly: z
    .preprocess((val) => {
      if (val === undefined || val === null || val === '') return undefined;
      return val === 'true' || val === '1';
    }, z.boolean().optional()),
});

export const departmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
  description: z.string().nullable(),
  headUserId: z.string().nullable(),
  headUser: z
    .object({
      id: z.string(),
      name: z.string(),
      email: z.string(),
    })
    .nullable(),
  isActive: z.boolean(),
  staffCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;
export type DepartmentListQuery = z.infer<typeof departmentListQuerySchema>;
export type Department = z.infer<typeof departmentSchema>;
