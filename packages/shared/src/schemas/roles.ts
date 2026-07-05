import { z } from 'zod';

export const permissionEntrySchema = z.object({
  id: z.string(),
  code: z.string(),
  module: z.string(),
  action: z.string(),
  granted: z.boolean(),
});

export const rolePermissionsResponseSchema = z.object({
  role: z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
    description: z.string().nullable(),
  }),
  permissions: z.array(permissionEntrySchema),
  readOnly: z.boolean(),
});

export const updateRolePermissionsSchema = z.object({
  permissionIds: z.array(z.string().min(1)),
});

export type PermissionEntry = z.infer<typeof permissionEntrySchema>;
export type RolePermissionsResponse = z.infer<typeof rolePermissionsResponseSchema>;
export type UpdateRolePermissionsInput = z.infer<typeof updateRolePermissionsSchema>;
