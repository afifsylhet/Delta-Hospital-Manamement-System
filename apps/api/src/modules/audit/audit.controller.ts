import type { NextFunction, Request, Response } from 'express';
import type { AuditExportInput, AuditListQuery } from '@delta-hms/shared';
import * as auditService from './audit.service.js';

export async function listAuditLogs(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: AuditListQuery }).validatedQuery!;
    const data = await auditService.listAuditLogs(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getEntityAuditLogs(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await auditService.getAuditLogsByEntity(String(req.params.entityType), String(req.params.entityId));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function exportAuditLogs(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await auditService.exportAuditLogs(req.body as AuditExportInput, req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
