import { Router } from 'express';
import { auditExportSchema, auditListQuerySchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as auditController from './audit.controller.js';

export const auditRouter = Router();

auditRouter.use(authenticate);

auditRouter.get('/', authorize('audit.view'), validateQuery(auditListQuerySchema), auditController.listAuditLogs);
auditRouter.get('/:entityType/:entityId', authorize('audit.view'), auditController.getEntityAuditLogs);
auditRouter.post('/export', authorize('audit.view'), validateBody(auditExportSchema), auditController.exportAuditLogs);
