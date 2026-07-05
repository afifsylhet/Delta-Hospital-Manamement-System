import { prisma, type Prisma } from '@delta-hms/database';
import type { CreateDepartmentInput, DepartmentListQuery, UpdateDepartmentInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { logger } from '../../utils/logger.js';

const includeHead = {
  headUser: {
    select: { id: true, name: true, email: true },
  },
  _count: { select: { users: true } },
} satisfies Prisma.DepartmentInclude;

function formatDepartment(dept: {
  id: string;
  name: string;
  code: string;
  description: string | null;
  headUserId: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  headUser: { id: string; name: string; email: string } | null;
  _count: { users: number };
}) {
  return {
    id: dept.id,
    name: dept.name,
    code: dept.code,
    description: dept.description,
    headUserId: dept.headUserId,
    headUser: dept.headUser,
    isActive: dept.isActive,
    staffCount: dept._count.users,
    createdAt: dept.createdAt.toISOString(),
    updatedAt: dept.updatedAt.toISOString(),
  };
}

async function assertHeadUserExists(headUserId?: string | null) {
  if (!headUserId) return;
  const user = await prisma.user.findFirst({
    where: { id: headUserId, deletedAt: null, status: { not: 'INACTIVE' } },
  });
  if (!user) {
    throw new AppError(400, 'INVALID_HEAD_USER', 'Department head must be an active staff member');
  }
}

export async function listDepartments(query: DepartmentListQuery) {
  const where: Prisma.DepartmentWhereInput = {
    deletedAt: null,
    ...(query.activeOnly ? { isActive: true } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: 'insensitive' } },
            { code: { contains: query.q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const departments = await prisma.department.findMany({
    where,
    include: includeHead,
    orderBy: { name: 'asc' },
  });

  return departments.map(formatDepartment);
}

export async function getDepartmentById(id: string) {
  const dept = await prisma.department.findFirst({
    where: { id, deletedAt: null },
    include: includeHead,
  });

  if (!dept) {
    throw new AppError(404, 'NOT_FOUND', 'Department not found');
  }

  return formatDepartment(dept);
}

export async function createDepartment(input: CreateDepartmentInput) {
  const code = input.code.toUpperCase();

  const existing = await prisma.department.findFirst({
    where: { OR: [{ code }, { name: input.name }], deletedAt: null },
  });
  if (existing) {
    throw new AppError(409, 'DEPARTMENT_EXISTS', 'Department code or name already exists');
  }

  await assertHeadUserExists(input.headUserId);

  const dept = await prisma.department.create({
    data: {
      name: input.name,
      code,
      description: input.description,
      headUserId: input.headUserId,
      isActive: input.isActive ?? true,
    },
    include: includeHead,
  });

  logger.info({ departmentId: dept.id, code }, 'Department created');
  return formatDepartment(dept);
}

export async function updateDepartment(id: string, input: UpdateDepartmentInput) {
  const dept = await prisma.department.findFirst({ where: { id, deletedAt: null } });
  if (!dept) {
    throw new AppError(404, 'NOT_FOUND', 'Department not found');
  }

  if (input.code && input.code.toUpperCase() !== dept.code) {
    const dup = await prisma.department.findFirst({
      where: { code: input.code.toUpperCase(), deletedAt: null, id: { not: id } },
    });
    if (dup) {
      throw new AppError(409, 'CODE_EXISTS', 'Department code already in use');
    }
  }

  if (input.name && input.name !== dept.name) {
    const dup = await prisma.department.findFirst({
      where: { name: input.name, deletedAt: null, id: { not: id } },
    });
    if (dup) {
      throw new AppError(409, 'NAME_EXISTS', 'Department name already in use');
    }
  }

  await assertHeadUserExists(input.headUserId);

  const updated = await prisma.department.update({
    where: { id },
    data: {
      name: input.name,
      code: input.code?.toUpperCase(),
      description: input.description,
      headUserId: input.headUserId,
      isActive: input.isActive,
    },
    include: includeHead,
  });

  logger.info({ departmentId: id }, 'Department updated');
  return formatDepartment(updated);
}

export async function deleteDepartment(id: string) {
  const dept = await prisma.department.findFirst({
    where: { id, deletedAt: null },
    include: { _count: { select: { users: true } } },
  });

  if (!dept) {
    throw new AppError(404, 'NOT_FOUND', 'Department not found');
  }

  if (dept._count.users > 0) {
    throw new AppError(
      400,
      'DEPARTMENT_IN_USE',
      'Cannot delete a department with assigned staff. Reassign staff first or deactivate instead.',
    );
  }

  await prisma.department.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });

  logger.info({ departmentId: id }, 'Department soft-deleted');
  return { message: 'Department deleted' };
}
