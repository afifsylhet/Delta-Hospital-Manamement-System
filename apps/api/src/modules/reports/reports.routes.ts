import { Router } from 'express';
import { reportExportSchema, reportQuerySchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as reportsController from './reports.controller.js';

export const reportsRouter = Router();

reportsRouter.use(authenticate);

reportsRouter.get('/', authorize('report.view'), reportsController.listReports);
reportsRouter.get('/:type', authorize('report.view'), validateQuery(reportQuerySchema), reportsController.getReport);
reportsRouter.post(
  '/:type/export',
  authorize('report.print'),
  validateBody(reportExportSchema),
  reportsController.exportReport,
);
