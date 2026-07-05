import { Router } from 'express';
import {
  updateHospitalSettingsSchema,
  updateSystemSettingsSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { logoUpload } from '../../middleware/upload.js';
import { validateBody } from '../../middleware/validate.js';
import * as settingsController from './settings.controller.js';

export const settingsRouter = Router();

settingsRouter.use(authenticate);

settingsRouter.get('/hospital', authorize('settings.view'), settingsController.getHospital);
settingsRouter.patch(
  '/hospital',
  authorize('settings.update'),
  validateBody(updateHospitalSettingsSchema),
  settingsController.patchHospital,
);

settingsRouter.get('/system', authorize('settings.view'), settingsController.getSystem);
settingsRouter.patch(
  '/system',
  authorize('settings.update'),
  validateBody(updateSystemSettingsSchema),
  settingsController.patchSystem,
);

settingsRouter.post(
  '/logo',
  authorize('settings.update'),
  logoUpload.single('logo'),
  settingsController.uploadLogo,
);
