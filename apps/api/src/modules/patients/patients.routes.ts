import { Router } from 'express';
import {
  createPatientSchema,
  patientExportSchema,
  patientListQuerySchema,
  patientSearchQuerySchema,
  updatePatientSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as patientsController from './patients.controller.js';

export const patientsRouter = Router();

patientsRouter.use(authenticate);

patientsRouter.get(
  '/search',
  authorize('patient.view'),
  validateQuery(patientSearchQuerySchema),
  patientsController.searchPatients,
);
patientsRouter.post(
  '/export',
  authorize('patient.print'),
  validateBody(patientExportSchema),
  patientsController.exportPatients,
);
patientsRouter.get(
  '/',
  authorize('patient.view'),
  validateQuery(patientListQuerySchema),
  patientsController.listPatients,
);
patientsRouter.post(
  '/',
  authorize('patient.create'),
  validateBody(createPatientSchema),
  patientsController.createPatient,
);
patientsRouter.get('/:id/timeline', authorize('patient.view'), patientsController.getPatientTimeline);
patientsRouter.get('/:id', authorize('patient.view'), patientsController.getPatient);
patientsRouter.patch(
  '/:id',
  authorize('patient.update'),
  validateBody(updatePatientSchema),
  patientsController.updatePatient,
);
patientsRouter.delete('/:id', authorize('patient.delete'), patientsController.deletePatient);
