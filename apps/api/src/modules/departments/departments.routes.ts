import { Router } from 'express';
import {
  createDepartmentSchema,
  departmentListQuerySchema,
  updateDepartmentSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as departmentsController from './departments.controller.js';

export const departmentsRouter = Router();

departmentsRouter.use(authenticate);

departmentsRouter.get(
  '/',
  authorize('department.view', 'staff.view', 'staff.create', 'staff.update'),
  validateQuery(departmentListQuerySchema),
  departmentsController.listDepartments,
);

departmentsRouter.post(
  '/',
  authorize('department.create'),
  validateBody(createDepartmentSchema),
  departmentsController.createDepartment,
);

departmentsRouter.get('/:id', authorize('department.view'), departmentsController.getDepartment);

departmentsRouter.patch(
  '/:id',
  authorize('department.update'),
  validateBody(updateDepartmentSchema),
  departmentsController.updateDepartment,
);

departmentsRouter.delete(
  '/:id',
  authorize('department.delete'),
  departmentsController.deleteDepartment,
);
