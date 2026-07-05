import { prisma, type Gender, type Prisma, type UserStatus } from '@delta-hms/database';
import type { CreateStaffInput, StaffListQuery, UpdateStaffInput } from '@delta-hms/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/error-handler.js';
import { sendOtpEmail } from '../../services/email.stub.js';
import { generateOtpCode, hashOtp } from '../../utils/crypto.js';
import { addDuration } from '../../utils/duration.js';
import { hashPassword } from '../../utils/password.js';
import { logger } from '../../utils/logger.js';

const staffInclude = {
  department: { select: { id: true, name: true, code: true } },
  roles: {
    include: {
      role: { select: { id: true, code: true, name: true } },
    },
  },
} satisfies Prisma.UserInclude;

function formatStaff(user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  phone: string | null;
  gender: Gender | null;
  employeeId: string | null;
  avatarUrl: string | null;
  status: UserStatus;
  departmentId: string | null;
  department: { id: string; name: string; code: string } | null;
  lastLoginAt: Date | null;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
  roles: { role: { id: string; code: string; name: string } }[];
}) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    name: user.name,
    phone: user.phone,
    gender: user.gender,
    employeeId: user.employeeId,
    avatarUrl: user.avatarUrl,
    status: user.status,
    departmentId: user.departmentId,
    department: user.department,
    roles: user.roles.map((ur) => ur.role),
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

async function assertRolesExist(roleIds: string[]) {
  const roles = await prisma.role.findMany({ where: { id: { in: roleIds } } });
  if (roles.length !== roleIds.length) {
    throw new AppError(400, 'INVALID_ROLE', 'One or more roles are invalid');
  }
}

async function assertDepartmentExists(departmentId?: string | null) {
  if (!departmentId) return;
  const dept = await prisma.department.findFirst({
    where: { id: departmentId, deletedAt: null },
  });
  if (!dept) {
    throw new AppError(400, 'INVALID_DEPARTMENT', 'Department not found');
  }
}

async function countActiveAdmins(excludeUserId?: string) {
  return prisma.user.count({
    where: {
      deletedAt: null,
      status: { in: ['ACTIVE', 'PENDING_VERIFICATION', 'LOCKED'] },
      id: excludeUserId ? { not: excludeUserId } : undefined,
      roles: { some: { role: { code: 'ADMIN' } } },
    },
  });
}

async function userIsAdmin(userId: string) {
  const count = await prisma.userRole.count({
    where: { userId, role: { code: 'ADMIN' } },
  });
  return count > 0;
}

export async function listStaff(query: StaffListQuery) {
  const { q, status, roleId, departmentId, page, limit } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(departmentId ? { departmentId } : {}),
    ...(roleId ? { roles: { some: { roleId } } } : {}),
    ...(q
      ? {
          OR: [
            { email: { contains: q, mode: 'insensitive' } },
            { firstName: { contains: q, mode: 'insensitive' } },
            { lastName: { contains: q, mode: 'insensitive' } },
            { name: { contains: q, mode: 'insensitive' } },
            { employeeId: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: staffInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items: items.map(formatStaff),
    total,
    page,
    limit,
  };
}

export async function getStaffById(id: string) {
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    include: staffInclude,
  });

  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'Staff member not found');
  }

  return formatStaff(user);
}

export async function createStaff(input: CreateStaffInput) {
  const email = input.email.toLowerCase();

  const existing = await prisma.user.findFirst({ where: { email } });
  if (existing) {
    throw new AppError(409, 'EMAIL_EXISTS', 'A user with this email already exists');
  }

  if (input.employeeId) {
    const dup = await prisma.user.findFirst({ where: { employeeId: input.employeeId } });
    if (dup) {
      throw new AppError(409, 'EMPLOYEE_ID_EXISTS', 'Employee ID already in use');
    }
  }

  await assertRolesExist(input.roleIds);
  await assertDepartmentExists(input.departmentId);

  const passwordHash = await hashPassword(input.temporaryPassword);
  const name = `${input.firstName} ${input.lastName}`.trim();

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        name,
        phone: input.phone,
        gender: input.gender as Gender | undefined,
        employeeId: input.employeeId,
        departmentId: input.departmentId,
        status: 'PENDING_VERIFICATION',
        mustChangePassword: true,
        roles: {
          create: input.roleIds.map((roleId) => ({ roleId })),
        },
        passwordHistory: {
          create: { passwordHash },
        },
      },
      include: staffInclude,
    });

    const otp = generateOtpCode();
    await tx.emailOtp.create({
      data: {
        userId: created.id,
        codeHash: hashOtp(otp),
        purpose: 'EMAIL_VERIFICATION',
        expiresAt: addDuration(new Date(), `${env.OTP_EXPIRY_MINUTES}m`),
      },
    });

    await sendOtpEmail(email, otp, 'EMAIL_VERIFICATION');
    logger.info({ userId: created.id, email }, 'Staff account created — welcome OTP sent (stub)');

    return created;
  });

  return formatStaff(user);
}

export async function updateStaff(id: string, input: UpdateStaffInput) {
  const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'Staff member not found');
  }

  if (input.roleIds) {
    await assertRolesExist(input.roleIds);
    if (await userIsAdmin(id) && input.roleIds.length > 0) {
      const newRoles = await prisma.role.findMany({ where: { id: { in: input.roleIds } } });
      const stillAdmin = newRoles.some((r) => r.code === 'ADMIN');
      if (!stillAdmin) {
        const otherAdmins = await countActiveAdmins(id);
        if (otherAdmins === 0) {
          throw new AppError(400, 'LAST_ADMIN', 'Cannot remove the last administrator role');
        }
      }
    }
  }

  await assertDepartmentExists(input.departmentId);

  if (input.employeeId && input.employeeId !== user.employeeId) {
    const dup = await prisma.user.findFirst({ where: { employeeId: input.employeeId, id: { not: id } } });
    if (dup) {
      throw new AppError(409, 'EMPLOYEE_ID_EXISTS', 'Employee ID already in use');
    }
  }

  const firstName = input.firstName ?? user.firstName;
  const lastName = input.lastName ?? user.lastName;
  const name = `${firstName} ${lastName}`.trim();

  const updated = await prisma.$transaction(async (tx) => {
    if (input.roleIds) {
      await tx.userRole.deleteMany({ where: { userId: id } });
      await tx.userRole.createMany({
        data: input.roleIds.map((roleId) => ({ userId: id, roleId })),
      });
    }

    return tx.user.update({
      where: { id },
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        name: input.firstName || input.lastName ? name : undefined,
        phone: input.phone,
        gender: input.gender as Gender | null | undefined,
        employeeId: input.employeeId,
        departmentId: input.departmentId,
        avatarUrl: input.avatarUrl,
      },
      include: staffInclude,
    });
  });

  return formatStaff(updated);
}

export async function deleteStaff(id: string) {
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    include: { roles: { include: { role: true } } },
  });

  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'Staff member not found');
  }

  const isAdmin = user.roles.some((ur) => ur.role.code === 'ADMIN');
  if (isAdmin) {
    const otherAdmins = await countActiveAdmins(id);
    if (otherAdmins === 0) {
      throw new AppError(400, 'LAST_ADMIN', 'Cannot delete the last administrator');
    }
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'INACTIVE' },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return { message: 'Staff member deleted' };
}

export async function activateStaff(id: string) {
  const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'Staff member not found');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { status: 'ACTIVE' },
    include: staffInclude,
  });

  return formatStaff(updated);
}

export async function deactivateStaff(id: string) {
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    include: { roles: { include: { role: true } } },
  });

  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'Staff member not found');
  }

  const isAdmin = user.roles.some((ur) => ur.role.code === 'ADMIN');
  if (isAdmin) {
    const otherAdmins = await countActiveAdmins(id);
    if (otherAdmins === 0) {
      throw new AppError(400, 'LAST_ADMIN', 'Cannot deactivate the last administrator');
    }
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: { status: 'INACTIVE' },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  const updated = await prisma.user.findUniqueOrThrow({
    where: { id },
    include: staffInclude,
  });

  return formatStaff(updated);
}

export async function getStaffActivity(id: string) {
  const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'Staff member not found');
  }

  const [activeSessions, recentSessions] = await Promise.all([
    prisma.refreshToken.count({
      where: { userId: id, revokedAt: null, expiresAt: { gt: new Date() } },
    }),
    prisma.refreshToken.findMany({
      where: { userId: id },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
        revokedAt: true,
      },
    }),
  ]);

  return {
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    activeSessions,
    recentSessions: recentSessions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      createdAt: s.createdAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      revokedAt: s.revokedAt?.toISOString() ?? null,
    })),
    recentActions: [],
  };
}
