import { Router } from 'express';
import { createDoctorSchema, doctorListQuerySchema, updateDoctorSchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as doctorsController from './doctors.controller.js';

export const doctorsRouter = Router();

doctorsRouter.use(authenticate);

doctorsRouter.get(
  '/',
  authorize('doctor.view'),
  validateQuery(doctorListQuerySchema),
  doctorsController.listDoctors,
);
doctorsRouter.post(
  '/',
  authorize('doctor.create'),
  validateBody(createDoctorSchema),
  doctorsController.createDoctor,
);
doctorsRouter.get('/:id/stats', authorize('doctor.view'), doctorsController.getDoctorStats);
doctorsRouter.get('/:id', authorize('doctor.view'), doctorsController.getDoctor);
doctorsRouter.patch(
  '/:id',
  authorize('doctor.update'),
  validateBody(updateDoctorSchema),
  doctorsController.updateDoctor,
);
doctorsRouter.delete('/:id', authorize('doctor.delete'), doctorsController.deleteDoctor);
