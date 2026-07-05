import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import { printDocumentTypeSchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import * as printController from './print.controller.js';
import * as printService from './print.service.js';

function authorizePrint(req: Request, _res: Response, next: NextFunction) {
  const parsed = printDocumentTypeSchema.safeParse(req.params.type);
  if (!parsed.success) {
    return next();
  }
  const permission = printService.getPrintPermission(parsed.data);
  return authorize(permission)(req, _res, next);
}

export const printRouter = Router();

printRouter.use(authenticate);

printRouter.get('/documents', printController.listDocumentTypes);
printRouter.get('/:type/:id', authorizePrint, printController.printDocument);
