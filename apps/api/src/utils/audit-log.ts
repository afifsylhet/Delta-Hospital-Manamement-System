import { prisma, type AuditAction, type Prisma } from '@delta-hms/database';

export interface AuditLogInput {
  userId?: string | null;
  action: AuditAction;
  module: string;
  entityType?: string;
  entityId?: string;
  oldValues?: Prisma.InputJsonValue;
  newValues?: Prisma.InputJsonValue;
  ipAddress?: string;
  userAgent?: string;
}

export async function writeAuditLog(input: AuditLogInput) {
  return prisma.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      module: input.module,
      entityType: input.entityType,
      entityId: input.entityId,
      oldValues: input.oldValues,
      newValues: input.newValues,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });
}

export async function createNotification(
  userId: string,
  category: 'STOCK' | 'FINANCE' | 'SECURITY' | 'CLINICAL' | 'HR',
  title: string,
  body: string,
  actionUrl?: string,
) {
  return prisma.notification.create({
    data: { userId, category, title, body, actionUrl },
  });
}
