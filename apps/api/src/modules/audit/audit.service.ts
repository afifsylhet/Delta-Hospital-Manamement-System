import { prisma, type AuditAction, type Prisma } from '@delta-hms/database';
import type { AuditExportInput, AuditListQuery } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { writeAuditLog } from '../../utils/audit-log.js';

function formatAuditLog(log: {
  id: string;
  userId: string | null;
  action: string;
  module: string;
  entityType: string | null;
  entityId: string | null;
  oldValues: Prisma.JsonValue;
  newValues: Prisma.JsonValue;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
  user?: { id: string; name: string; email: string } | null;
}) {
  return {
    id: log.id,
    userId: log.userId,
    action: log.action,
    module: log.module,
    entityType: log.entityType,
    entityId: log.entityId,
    oldValues: log.oldValues,
    newValues: log.newValues,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    user: log.user,
    createdAt: log.createdAt.toISOString(),
  };
}

function buildWhere(query: AuditListQuery | AuditExportInput): Prisma.AuditLogWhereInput {
  return {
    ...(query.userId ? { userId: query.userId } : {}),
    ...(query.module ? { module: query.module } : {}),
    ...('action' in query && query.action ? { action: query.action as AuditAction } : {}),
    ...('entityType' in query && query.entityType ? { entityType: query.entityType } : {}),
    ...('entityId' in query && query.entityId ? { entityId: query.entityId } : {}),
    ...(query.from || query.to
      ? {
          createdAt: {
            ...(query.from ? { gte: new Date(query.from) } : {}),
            ...(query.to ? { lte: new Date(query.to) } : {}),
          },
        }
      : {}),
  };
}

export async function listAuditLogs(query: AuditListQuery) {
  const { page, limit } = query;
  const skip = (page - 1) * limit;
  const where = buildWhere(query);
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);
  return { items: items.map(formatAuditLog), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getAuditLogsByEntity(entityType: string, entityId: string) {
  const items = await prisma.auditLog.findMany({
    where: { entityType, entityId },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return items.map(formatAuditLog);
}

export async function exportAuditLogs(input: AuditExportInput, userId: string) {
  const where = buildWhere(input);
  const items = await prisma.auditLog.findMany({
    where,
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 5000,
  });

  await writeAuditLog({
    userId,
    action: 'EXPORT',
    module: 'audit',
    newValues: { count: items.length, filters: input },
  });

  const headers = ['createdAt', 'user', 'action', 'module', 'entityType', 'entityId', 'ipAddress'];
  const rows = items.map((log) => [
    log.createdAt.toISOString(),
    log.user?.email ?? '',
    log.action,
    log.module,
    log.entityType ?? '',
    log.entityId ?? '',
    log.ipAddress ?? '',
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
  return { filename: `audit-log-${new Date().toISOString().slice(0, 10)}.csv`, csv, count: items.length };
}
