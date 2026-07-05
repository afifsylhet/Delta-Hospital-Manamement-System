import { prisma, type Prisma } from '@delta-hms/database';
import type { BulkScheduleInput, CreateScheduleInput, ScheduleListQuery } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { writeAuditLog } from '../../utils/audit-log.js';

const scheduleInclude = {
  user: { select: { id: true, name: true, email: true } },
  shiftTemplate: { select: { id: true, code: true, name: true, startTime: true, endTime: true } },
  department: { select: { id: true, name: true, code: true } },
} satisfies Prisma.StaffScheduleInclude;

function formatSchedule(s: {
  id: string;
  userId: string;
  date: Date;
  shiftTemplateId: string;
  departmentId: string | null;
  notes: string | null;
  user?: { id: string; name: string; email: string };
  shiftTemplate?: { id: string; code: string; name: string; startTime: string; endTime: string };
  department?: { id: string; name: string; code: string } | null;
}) {
  return {
    id: s.id,
    userId: s.userId,
    date: s.date.toISOString().slice(0, 10),
    shiftTemplateId: s.shiftTemplateId,
    departmentId: s.departmentId,
    notes: s.notes,
    user: s.user,
    shiftTemplate: s.shiftTemplate,
    department: s.department,
  };
}

export async function listShiftTemplates() {
  const templates = await prisma.shiftTemplate.findMany({ orderBy: { startTime: 'asc' } });
  return templates.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    startTime: t.startTime,
    endTime: t.endTime,
  }));
}

export async function listSchedules(query: ScheduleListQuery) {
  const start = query.startDate ? new Date(query.startDate) : new Date();
  if (!query.startDate) {
    start.setDate(start.getDate() - start.getDay());
  }
  const end = query.endDate
    ? new Date(query.endDate)
    : new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000);

  const where: Prisma.StaffScheduleWhereInput = {
    date: { gte: start, lte: end },
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.userId ? { userId: query.userId } : {}),
  };

  const [items, shiftTemplates] = await Promise.all([
    prisma.staffSchedule.findMany({ where, include: scheduleInclude, orderBy: [{ date: 'asc' }, { user: { name: 'asc' } }] }),
    listShiftTemplates(),
  ]);

  return { items: items.map(formatSchedule), shiftTemplates, startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
}

async function assertNoConflict(userId: string, date: Date, excludeId?: string) {
  const existing = await prisma.staffSchedule.findFirst({
    where: {
      userId,
      date,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    include: { shiftTemplate: true },
  });
  if (existing) {
    throw new AppError(409, 'SCHEDULE_CONFLICT', `Staff already scheduled for ${date.toISOString().slice(0, 10)} (${existing.shiftTemplate.name})`);
  }
}

export async function createSchedule(input: CreateScheduleInput, actorId: string) {
  const date = new Date(input.date);
  const [user, template] = await Promise.all([
    prisma.user.findFirst({ where: { id: input.userId, deletedAt: null, status: 'ACTIVE' } }),
    prisma.shiftTemplate.findUnique({ where: { id: input.shiftTemplateId } }),
  ]);
  if (!user) throw new AppError(400, 'INVALID_USER', 'Staff member not found');
  if (!template) throw new AppError(400, 'INVALID_SHIFT', 'Shift template not found');

  await assertNoConflict(input.userId, date);

  const schedule = await prisma.staffSchedule.create({
    data: {
      userId: input.userId,
      date,
      shiftTemplateId: input.shiftTemplateId,
      departmentId: input.departmentId,
      notes: input.notes,
    },
    include: scheduleInclude,
  });

  await writeAuditLog({
    userId: actorId,
    action: 'CREATE',
    module: 'schedule',
    entityType: 'StaffSchedule',
    entityId: schedule.id,
    newValues: { userId: input.userId, date: input.date, shift: template.code },
  });

  return formatSchedule(schedule);
}

export async function bulkUpsertSchedules(input: BulkScheduleInput, actorId: string) {
  const results = [];
  for (const item of input.schedules) {
    const date = new Date(item.date);
    const existing = await prisma.staffSchedule.findUnique({
      where: { userId_date: { userId: item.userId, date } },
    });

    if (existing) {
      const updated = await prisma.staffSchedule.update({
        where: { id: existing.id },
        data: {
          shiftTemplateId: item.shiftTemplateId,
          departmentId: item.departmentId,
          notes: item.notes,
        },
        include: scheduleInclude,
      });
      results.push(formatSchedule(updated));
    } else {
      const created = await createSchedule(item, actorId);
      results.push(created);
    }
  }
  return results;
}

export async function deleteSchedule(id: string, actorId: string) {
  const schedule = await prisma.staffSchedule.findUnique({ where: { id }, include: scheduleInclude });
  if (!schedule) throw new AppError(404, 'NOT_FOUND', 'Schedule entry not found');

  await prisma.staffSchedule.delete({ where: { id } });

  await writeAuditLog({
    userId: actorId,
    action: 'DELETE',
    module: 'schedule',
    entityType: 'StaffSchedule',
    entityId: id,
    oldValues: { userId: schedule.userId, date: schedule.date.toISOString().slice(0, 10) },
  });

  return { id };
}
