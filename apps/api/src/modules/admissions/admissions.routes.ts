import { Router } from 'express';
import {
  admissionListQuerySchema,
  bedAvailabilityQuerySchema,
  createAdmissionSchema,
  dischargeAdmissionSchema,
  transferAdmissionSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as admissionsController from './admissions.controller.js';

export const wardsRouter = Router();
export const bedsRouter = Router();
export const admissionsRouter = Router();

wardsRouter.use(authenticate);
bedsRouter.use(authenticate);
admissionsRouter.use(authenticate);

wardsRouter.get('/', authorize('admission.view'), admissionsController.listWards);

bedsRouter.get('/availability', authorize('admission.view'), validateQuery(bedAvailabilityQuerySchema), admissionsController.getBedAvailability);
bedsRouter.get('/occupancy', authorize('admission.view'), admissionsController.getOccupancy);
bedsRouter.get('/', authorize('admission.view'), admissionsController.listBeds);

admissionsRouter.get(
  '/',
  authorize('admission.view'),
  validateQuery(admissionListQuerySchema),
  admissionsController.listAdmissions,
);
admissionsRouter.post(
  '/',
  authorize('admission.create'),
  validateBody(createAdmissionSchema),
  admissionsController.createAdmission,
);
admissionsRouter.get('/:id', authorize('admission.view'), admissionsController.getAdmission);
admissionsRouter.post(
  '/:id/transfer',
  authorize('admission.update'),
  validateBody(transferAdmissionSchema),
  admissionsController.transferAdmission,
);
admissionsRouter.post(
  '/:id/discharge',
  authorize('admission.update'),
  validateBody(dischargeAdmissionSchema),
  admissionsController.dischargeAdmission,
);
