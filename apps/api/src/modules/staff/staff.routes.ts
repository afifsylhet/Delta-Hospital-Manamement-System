import { Router } from 'express';
import {
  createStaffSchema,
  staffListQuerySchema,
  updateStaffSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as staffController from './staff.controller.js';

export const staffRouter = Router();

staffRouter.use(authenticate);

staffRouter.get(
  '/',
  authorize('staff.view'),
  validateQuery(staffListQuerySchema),
  staffController.listStaff,
);
staffRouter.post(
  '/',
  authorize('staff.create'),
  validateBody(createStaffSchema),
  staffController.createStaff,
);
staffRouter.get('/:id/activity', authorize('staff.view'), staffController.getStaffActivity);
staffRouter.post('/:id/activate', authorize('staff.update'), staffController.activateStaff);
staffRouter.post('/:id/deactivate', authorize('staff.update'), staffController.deactivateStaff);
staffRouter.get('/:id', authorize('staff.view'), staffController.getStaff);
staffRouter.patch(
  '/:id',
  authorize('staff.update'),
  validateBody(updateStaffSchema),
  staffController.updateStaff,
);
staffRouter.delete('/:id', authorize('staff.delete'), staffController.deleteStaff);
