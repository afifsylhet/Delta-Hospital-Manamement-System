import { prisma } from '@delta-hms/database';
import { AppError } from '../../middleware/error-handler.js';
import { logger } from '../../utils/logger.js';

export async function listRoles() {
  return prisma.role.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, code: true, name: true, description: true },
  });
}

export async function getRolePermissions(roleId: string) {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    select: { id: true, code: true, name: true, description: true },
  });

  if (!role) {
    throw new AppError(404, 'NOT_FOUND', 'Role not found');
  }

  const allPermissions = await prisma.permission.findMany({
    orderBy: [{ module: 'asc' }, { action: 'asc' }],
    select: { id: true, code: true, module: true, action: true },
  });

  const grantedIds = new Set(
    (
      await prisma.rolePermission.findMany({
        where: { roleId },
        select: { permissionId: true },
      })
    ).map((rp) => rp.permissionId),
  );

  const isAdminRole = role.code === 'ADMIN';

  return {
    role,
    permissions: allPermissions.map((p) => ({
      ...p,
      granted: isAdminRole || grantedIds.has(p.id),
    })),
    readOnly: isAdminRole,
  };
}

export async function updateRolePermissions(
  roleId: string,
  permissionIds: string[],
  actorUserId: string,
) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });

  if (!role) {
    throw new AppError(404, 'NOT_FOUND', 'Role not found');
  }

  if (role.code === 'ADMIN') {
    throw new AppError(400, 'ADMIN_ROLE_IMMUTABLE', 'Administrator role permissions cannot be modified');
  }

  const uniqueIds = [...new Set(permissionIds)];

  if (uniqueIds.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'At least one permission is required');
  }

  const permissions = await prisma.permission.findMany({
    where: { id: { in: uniqueIds } },
  });

  if (permissions.length !== uniqueIds.length) {
    throw new AppError(400, 'INVALID_PERMISSION', 'One or more permissions are invalid');
  }

  await prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId } });
    await tx.rolePermission.createMany({
      data: uniqueIds.map((permissionId) => ({ roleId, permissionId })),
    });
  });

  logger.info(
    { roleId, roleCode: role.code, actorUserId, permissionCount: uniqueIds.length },
    'Role permissions updated',
  );

  return getRolePermissions(roleId);
}
