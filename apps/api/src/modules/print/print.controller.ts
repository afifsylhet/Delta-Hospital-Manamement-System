import type { NextFunction, Request, Response } from 'express';
import { printDocumentTypeSchema } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import * as printService from './print.service.js';

export async function listDocumentTypes(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = printService.listPrintDocumentTypes();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function printDocument(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = printDocumentTypeSchema.safeParse(req.params.type);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid document type');
    }

    const reportType = typeof req.query.reportType === 'string' ? req.query.reportType : undefined;
    const data = await printService.getPrintDocument(parsed.data, String(req.params.id), reportType);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
