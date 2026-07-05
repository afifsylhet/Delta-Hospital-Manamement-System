import { Router } from 'express';
import { bulkScheduleSchema, createScheduleSchema, scheduleListQuerySchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as schedulesController from './schedules.controller.js';

export const schedulesRouter = Router();

schedulesRouter.use(authenticate);

schedulesRouter.get(
  '/',
  authorize('schedule.view'),
  validateQuery(scheduleListQuerySchema),
  schedulesController.listSchedules,
);
schedulesRouter.post(
  '/',
  authorize('schedule.create'),
  validateBody(createScheduleSchema),
  schedulesController.createSchedule,
);
schedulesRouter.put(
  '/bulk',
  authorize('schedule.update'),
  validateBody(bulkScheduleSchema),
  schedulesController.bulkUpdateSchedules,
);
schedulesRouter.delete('/:id', authorize('schedule.delete'), schedulesController.deleteSchedule);
