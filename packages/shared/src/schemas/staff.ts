import { z } from 'zod';
import { emailSchema, passwordSchema } from './auth.js';

export const genderSchema = z.enum(['MALE', 'FEMALE', 'OTHER']);

export const createStaffSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: emailSchema,
  phone: z.string().max(20).optional(),
  gender: genderSchema.optional(),
  roleIds: z.array(z.string().min(1)).min(1, 'At least one role is required'),
  departmentId: z.string().optional(),
  employeeId: z.string().max(50).optional(),
  temporaryPassword: passwordSchema,
});

export const updateStaffSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).optional().nullable(),
  gender: genderSchema.optional().nullable(),
  roleIds: z.array(z.string().min(1)).min(1).optional(),
  departmentId: z.string().optional().nullable(),
  employeeId: z.string().max(50).optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
});

export const staffListQuerySchema = z.object({
  q: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'LOCKED', 'PENDING_VERIFICATION']).optional(),
  roleId: z.string().optional(),
  departmentId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const staffRoleSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
});

export const staffDepartmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
});

export const staffMemberSchema = z.object({
  id: z.string(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  gender: genderSchema.nullable(),
  employeeId: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  status: z.string(),
  departmentId: z.string().nullable(),
  department: staffDepartmentSchema.nullable(),
  roles: z.array(staffRoleSchema),
  lastLoginAt: z.string().nullable(),
  mustChangePassword: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const staffListResponseSchema = z.object({
  items: z.array(staffMemberSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
export type StaffListQuery = z.infer<typeof staffListQuerySchema>;
export type StaffMember = z.infer<typeof staffMemberSchema>;
