import type { NextFunction, Request, Response } from 'express';
import type { UpdateRolePermissionsInput } from '@delta-hms/shared';
import * as rolesService from './roles.service.js';

export async function listRoles(_req: Request, res: Response, next: NextFunction) {
  try {
    const roles = await rolesService.listRoles();
    res.json({ success: true, data: roles });
  } catch (error) {
    next(error);
  }
}

export async function getRolePermissions(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await rolesService.getRolePermissions(String(req.params.id));
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function updateRolePermissions(req: Request, res: Response, next: NextFunction) {
  try {
    const { permissionIds } = req.body as UpdateRolePermissionsInput;
    const result = await rolesService.updateRolePermissions(
      String(req.params.id),
      permissionIds,
      req.user!.sub,
    );
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
