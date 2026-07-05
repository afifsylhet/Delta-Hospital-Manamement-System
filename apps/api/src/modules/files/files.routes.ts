import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { fileUpload } from '../../middleware/file-upload.js';
import * as filesController from './files.controller.js';
import * as filesService from './files.service.js';
import type { FileEntityType } from '@delta-hms/shared';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/error-handler.js';

function authorizeFileUpload(req: Request, _res: Response, next: NextFunction) {
  const entityType = (req.body?.entityType as FileEntityType | undefined) ?? 'GENERAL';
  const permission = filesService.getRequiredUploadPermission(entityType);
  if (!permission) {
    return next(new AppError(403, 'FORBIDDEN', 'Upload not permitted for this entity'));
  }
  return authorize(permission)(req, _res, next);
}

export const filesRouter = Router();

filesRouter.get('/:id/download', filesController.downloadFile);

filesRouter.use(authenticate);

filesRouter.get('/', authorize('file.view'), filesController.listFiles);
filesRouter.post(
  '/upload',
  fileUpload.single('file'),
  authorizeFileUpload,
  filesController.uploadFile,
);
filesRouter.get('/:id', filesController.getFile);
filesRouter.delete('/:id', authorize('file.delete'), filesController.deleteFile);
