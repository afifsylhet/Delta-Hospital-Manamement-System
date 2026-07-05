import { Router } from 'express';
import {
  createClinicalNoteSchema,
  createDiagnosisSchema,
  createEncounterSchema,
  encounterListQuerySchema,
  updateEncounterSchema,
  vitalSignSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as encountersController from './encounters.controller.js';

export const encountersRouter = Router();

encountersRouter.use(authenticate);

encountersRouter.get(
  '/',
  authorize('encounter.view'),
  validateQuery(encounterListQuerySchema),
  encountersController.listEncounters,
);
encountersRouter.post(
  '/',
  authorize('encounter.create'),
  validateBody(createEncounterSchema),
  encountersController.createEncounter,
);
encountersRouter.get('/:id', authorize('encounter.view'), encountersController.getEncounter);
encountersRouter.patch(
  '/:id',
  authorize('encounter.update'),
  validateBody(updateEncounterSchema),
  encountersController.updateEncounter,
);
encountersRouter.post(
  '/:id/vitals',
  authorize('encounter.update'),
  validateBody(vitalSignSchema),
  encountersController.addVitals,
);
encountersRouter.post(
  '/:id/notes',
  authorize('encounter.update'),
  validateBody(createClinicalNoteSchema),
  encountersController.addNote,
);
encountersRouter.post(
  '/:id/diagnoses',
  authorize('encounter.update'),
  validateBody(createDiagnosisSchema),
  encountersController.addDiagnosis,
);
encountersRouter.post('/:id/sign', authorize('encounter.update'), encountersController.signEncounter);

export const patientEncountersRouter = Router();
patientEncountersRouter.use(authenticate);
patientEncountersRouter.get(
  '/:patientId/encounters',
  authorize('encounter.view'),
  encountersController.listPatientEncounters,
);
