import type { NextFunction, Request, Response } from 'express';
import type { ImportCommitInput, ImportEntity, ImportPreviewInput } from '@delta-hms/shared';
import * as importService from './import.service.js';

export async function previewImport(req: Request, res: Response, next: NextFunction) {
  try {
    const entity = String(req.params.entity);
    importService.assertImportPermission(entity, req.user!.permissions);
    const data = await importService.previewImport(entity as ImportEntity, (req.body as ImportPreviewInput).csv);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function commitImport(req: Request, res: Response, next: NextFunction) {
  try {
    const entity = String(req.params.entity);
    importService.assertImportPermission(entity, req.user!.permissions);
    const data = await importService.commitImport(
      entity as ImportEntity,
      (req.body as ImportCommitInput).rows,
      req.user!.sub,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
