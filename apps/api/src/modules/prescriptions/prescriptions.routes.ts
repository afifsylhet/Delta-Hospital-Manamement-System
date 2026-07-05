import { Router } from 'express';
import {
  createPrescriptionSchema,
  dispensePrescriptionSchema,
  prescriptionListQuerySchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as prescriptionsController from './prescriptions.controller.js';

export const prescriptionsRouter = Router();

prescriptionsRouter.use(authenticate);

prescriptionsRouter.get(
  '/',
  authorize('prescription.view'),
  validateQuery(prescriptionListQuerySchema),
  prescriptionsController.listPrescriptions,
);
prescriptionsRouter.post(
  '/',
  authorize('prescription.create'),
  validateBody(createPrescriptionSchema),
  prescriptionsController.createPrescription,
);
prescriptionsRouter.get('/:id/print', authorize('prescription.print'), prescriptionsController.printPrescription);
prescriptionsRouter.get('/:id', authorize('prescription.view'), prescriptionsController.getPrescription);
prescriptionsRouter.post(
  '/:id/dispense',
  authorize('prescription.update'),
  validateBody(dispensePrescriptionSchema),
  prescriptionsController.dispensePrescription,
);
