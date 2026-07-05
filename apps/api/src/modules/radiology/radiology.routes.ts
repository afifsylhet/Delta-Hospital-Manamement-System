import { Router } from 'express';
import {
  createImagingOrderSchema,
  createImagingStudySchema,
  imagingListQuerySchema,
  imagingReportSchema,
  updateImagingOrderSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as radiologyController from './radiology.controller.js';

export const imagingStudiesRouter = Router();
export const imagingOrdersRouter = Router();

imagingStudiesRouter.use(authenticate);
imagingOrdersRouter.use(authenticate);

imagingStudiesRouter.get('/', authorize('radiology.view'), radiologyController.listImagingStudies);
imagingStudiesRouter.post(
  '/',
  authorize('radiology.create'),
  validateBody(createImagingStudySchema),
  radiologyController.createImagingStudy,
);

imagingOrdersRouter.get(
  '/',
  authorize('radiology.view'),
  validateQuery(imagingListQuerySchema),
  radiologyController.listImagingOrders,
);
imagingOrdersRouter.post(
  '/',
  authorize('radiology.create'),
  validateBody(createImagingOrderSchema),
  radiologyController.createImagingOrder,
);
imagingOrdersRouter.get('/:id/print', authorize('radiology.print'), radiologyController.printImagingOrder);
imagingOrdersRouter.get('/:id', authorize('radiology.view'), radiologyController.getImagingOrder);
imagingOrdersRouter.patch(
  '/:id',
  authorize('radiology.update'),
  validateBody(updateImagingOrderSchema),
  radiologyController.updateImagingOrder,
);
imagingOrdersRouter.post(
  '/:id/report',
  authorize('radiology.update'),
  validateBody(imagingReportSchema),
  radiologyController.submitImagingReport,
);
