import { Router } from 'express';
import { importCommitSchema, importPreviewSchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { validateBody } from '../../middleware/validate.js';
import * as importController from './import.controller.js';

export const importRouter = Router();

importRouter.use(authenticate);

importRouter.post('/:entity/preview', validateBody(importPreviewSchema), importController.previewImport);
importRouter.post('/:entity/commit', validateBody(importCommitSchema), importController.commitImport);
