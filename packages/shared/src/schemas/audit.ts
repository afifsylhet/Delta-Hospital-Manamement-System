import { z } from 'zod';

export const auditActionSchema = z.enum(['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'VOID', 'APPROVE', 'EXPORT']);

export const auditListQuerySchema = z.object({
  userId: z.string().optional(),
  module: z.string().optional(),
  action: auditActionSchema.optional(),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const auditExportSchema = z.object({
  userId: z.string().optional(),
  module: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export type AuditListQuery = z.infer<typeof auditListQuerySchema>;
export type AuditExportInput = z.infer<typeof auditExportSchema>;
