import { Router } from 'express';
import { updateRolePermissionsSchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import * as rolesController from './roles.controller.js';

export const rolesRouter = Router();

rolesRouter.get(
  '/',
  authenticate,
  authorize('role.view', 'staff.view'),
  rolesController.listRoles,
);

rolesRouter.get(
  '/:id/permissions',
  authenticate,
  authorize('role.view'),
  rolesController.getRolePermissions,
);

rolesRouter.put(
  '/:id/permissions',
  authenticate,
  authorize('role.update'),
  validateBody(updateRolePermissionsSchema),
  rolesController.updateRolePermissions,
);
