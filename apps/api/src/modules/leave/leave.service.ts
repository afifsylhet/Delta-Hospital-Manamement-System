import { prisma, type Prisma } from '@delta-hms/database';
import type { CreateLeaveRequestInput, LeaveBalanceQuery, LeaveListQuery, RejectLeaveRequestInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { createNotification, writeAuditLog } from '../../utils/audit-log.js';

function leaveDays(start: Date, end: Date) {
  return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

const leaveInclude = {
  user: { select: { id: true, name: true, email: true } },
  approver: { select: { id: true, name: true } },
} satisfies Prisma.LeaveRequestInclude;

function formatLeave(l: {
  id: string;
  userId: string;
  type: string;
  startDate: Date;
  endDate: Date;
  status: string;
  reason: string | null;
  approverId: string | null;
  approvedAt: Date | null;
  rejectedReason: string | null;
  createdAt: Date;
  user?: { id: string; name: string; email: string };
  approver?: { id: string; name: string } | null;
}) {
  return {
    id: l.id,
    userId: l.userId,
    type: l.type,
    startDate: l.startDate.toISOString().slice(0, 10),
    endDate: l.endDate.toISOString().slice(0, 10),
    days: leaveDays(l.startDate, l.endDate),
    status: l.status,
    reason: l.reason,
    approverId: l.approverId,
    approvedAt: l.approvedAt?.toISOString() ?? null,
    rejectedReason: l.rejectedReason,
    user: l.user,
    approver: l.approver,
    createdAt: l.createdAt.toISOString(),
  };
}

export async function listLeaveRequests(query: LeaveListQuery) {
  const { page, limit, userId, status } = query;
  const skip = (page - 1) * limit;
  const where: Prisma.LeaveRequestWhereInput = {
    ...(userId ? { userId } : {}),
    ...(status ? { status } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.leaveRequest.findMany({ where, include: leaveInclude, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.leaveRequest.count({ where }),
  ]);
  return { items: items.map(formatLeave), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function createLeaveRequest(userId: string, input: CreateLeaveRequestInput) {
  const startDate = new Date(input.startDate);
  const endDate = new Date(input.endDate);
  if (endDate < startDate) throw new AppError(400, 'INVALID_DATES', 'End date must be on or after start date');

  const leave = await prisma.leaveRequest.create({
    data: { userId, type: input.type, startDate, endDate, reason: input.reason },
    include: leaveInclude,
  });

  await writeAuditLog({
    userId,
    action: 'CREATE',
    module: 'leave',
    entityType: 'LeaveRequest',
    entityId: leave.id,
    newValues: { type: input.type, startDate: input.startDate, endDate: input.endDate },
  });

  return formatLeave(leave);
}

export async function approveLeaveRequest(id: string, approverId: string) {
  const leave = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!leave) throw new AppError(404, 'NOT_FOUND', 'Leave request not found');
  if (leave.status !== 'PENDING') throw new AppError(400, 'INVALID_STATUS', 'Request is not pending');

  const days = leaveDays(leave.startDate, leave.endDate);
  const updated = await prisma.$transaction(async (tx) => {
    if (leave.type !== 'UNPAID') {
      const year = new Date().getFullYear();
      const balance = await tx.leaveBalance.findUnique({
        where: { userId_year_type: { userId: leave.userId, year, type: leave.type } },
      });
      const defaults: Record<string, number> = { ANNUAL: 20, SICK: 10, EMERGENCY: 5, UNPAID: 0 };
      const total = balance?.total ?? defaults[leave.type] ?? 0;
      const used = balance?.used ?? 0;
      if (used + days > total) {
        throw new AppError(400, 'INSUFFICIENT_BALANCE', 'Insufficient leave balance');
      }
      await tx.leaveBalance.upsert({
        where: { userId_year_type: { userId: leave.userId, year, type: leave.type } },
        create: { userId: leave.userId, year, type: leave.type, total, used: days },
        update: { used: { increment: days } },
      });
    }

    return tx.leaveRequest.update({
      where: { id },
      data: { status: 'APPROVED', approverId, approvedAt: new Date() },
      include: leaveInclude,
    });
  });

  await createNotification(
    leave.userId,
    'HR',
    'Leave approved',
    `Your ${leave.type.toLowerCase()} leave (${updated.startDate.toISOString().slice(0, 10)} – ${updated.endDate.toISOString().slice(0, 10)}) was approved.`,
    '/leave',
  );

  await writeAuditLog({
    userId: approverId,
    action: 'APPROVE',
    module: 'leave',
    entityType: 'LeaveRequest',
    entityId: id,
    newValues: { status: 'APPROVED' },
  });

  return formatLeave(updated);
}

export async function rejectLeaveRequest(id: string, approverId: string, input: RejectLeaveRequestInput) {
  const leave = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!leave) throw new AppError(404, 'NOT_FOUND', 'Leave request not found');
  if (leave.status !== 'PENDING') throw new AppError(400, 'INVALID_STATUS', 'Request is not pending');

  const updated = await prisma.leaveRequest.update({
    where: { id },
    data: { status: 'REJECTED', approverId, approvedAt: new Date(), rejectedReason: input.rejectedReason },
    include: leaveInclude,
  });

  await createNotification(
    leave.userId,
    'HR',
    'Leave rejected',
    `Your leave request was rejected: ${input.rejectedReason}`,
    '/leave',
  );

  await writeAuditLog({
    userId: approverId,
    action: 'UPDATE',
    module: 'leave',
    entityType: 'LeaveRequest',
    entityId: id,
    newValues: { status: 'REJECTED', rejectedReason: input.rejectedReason },
  });

  return formatLeave(updated);
}

export async function listLeaveBalances(query: LeaveBalanceQuery) {
  const year = query.year ?? new Date().getFullYear();
  const where: Prisma.LeaveBalanceWhereInput = {
    year,
    ...(query.userId ? { userId: query.userId } : {}),
  };
  const balances = await prisma.leaveBalance.findMany({
    where,
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { user: { name: 'asc' } },
  });
  return balances.map((b) => ({
    id: b.id,
    userId: b.userId,
    user: b.user,
    year: b.year,
    type: b.type,
    total: b.total,
    used: b.used,
    remaining: b.total - b.used,
  }));
}
