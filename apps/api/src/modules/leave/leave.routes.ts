import { Router } from 'express';
import {
  createLeaveRequestSchema,
  leaveBalanceQuerySchema,
  leaveListQuerySchema,
  rejectLeaveRequestSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as leaveController from './leave.controller.js';

export const leaveRequestsRouter = Router();
export const leaveBalancesRouter = Router();

leaveRequestsRouter.use(authenticate);
leaveBalancesRouter.use(authenticate);

leaveRequestsRouter.get(
  '/',
  authorize('leave.view'),
  validateQuery(leaveListQuerySchema),
  leaveController.listLeaveRequests,
);
leaveRequestsRouter.post(
  '/',
  authorize('leave.create'),
  validateBody(createLeaveRequestSchema),
  leaveController.createLeaveRequest,
);
leaveRequestsRouter.post('/:id/approve', authorize('leave.approve'), leaveController.approveLeaveRequest);
leaveRequestsRouter.post(
  '/:id/reject',
  authorize('leave.approve'),
  validateBody(rejectLeaveRequestSchema),
  leaveController.rejectLeaveRequest,
);

leaveBalancesRouter.get(
  '/',
  authorize('leave.view'),
  validateQuery(leaveBalanceQuerySchema),
  leaveController.listLeaveBalances,
);
