import { Router } from 'express';
import { authenticate, optionalAuthenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import * as systemController from './system.controller.js';

export const systemRouter = Router();

systemRouter.get('/health', optionalAuthenticate, systemController.getHealth);
systemRouter.get('/system/backup-status', authenticate, authorize('settings.view'), systemController.getBackupStatus);
systemRouter.post('/system/backup/trigger', authenticate, authorize('settings.update'), systemController.triggerBackup);
