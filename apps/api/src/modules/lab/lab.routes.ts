import { Router } from 'express';
import {
  completeLabOrderSchema,
  createLabOrderSchema,
  createLabTestSchema,
  labListQuerySchema,
  labResultInputSchema,
  updateLabOrderSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as labController from './lab.controller.js';

export const labTestsRouter = Router();
export const labOrdersRouter = Router();

labTestsRouter.use(authenticate);
labOrdersRouter.use(authenticate);

labTestsRouter.get('/', authorize('lab.view'), labController.listLabTests);
labTestsRouter.post(
  '/',
  authorize('lab.create'),
  validateBody(createLabTestSchema),
  labController.createLabTest,
);

labOrdersRouter.get(
  '/',
  authorize('lab.view'),
  validateQuery(labListQuerySchema),
  labController.listLabOrders,
);
labOrdersRouter.post(
  '/',
  authorize('lab.create'),
  validateBody(createLabOrderSchema),
  labController.createLabOrder,
);
labOrdersRouter.get('/:id/print', authorize('lab.print'), labController.printLabOrder);
labOrdersRouter.get('/:id', authorize('lab.view'), labController.getLabOrder);
labOrdersRouter.patch(
  '/:id',
  authorize('lab.update'),
  validateBody(updateLabOrderSchema),
  labController.updateLabOrder,
);
labOrdersRouter.post(
  '/:id/results',
  authorize('lab.update'),
  validateBody(labResultInputSchema),
  labController.recordLabResults,
);
labOrdersRouter.post(
  '/:id/complete',
  authorize('lab.update'),
  validateBody(completeLabOrderSchema),
  labController.completeLabOrder,
);
