import type { NextFunction, Request, Response } from 'express';
import type { FileEntityType } from '@delta-hms/shared';
import fs from 'node:fs';
import { AppError } from '../../middleware/error-handler.js';
import { verifyFileDownloadToken } from '../../utils/file-token.js';
import * as filesService from './files.service.js';

export async function uploadFile(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError(400, 'VALIDATION_ERROR', 'File is required');
    }

    const entityType = (req.body.entityType as FileEntityType | undefined) ?? 'GENERAL';
    const entityId = typeof req.body.entityId === 'string' ? req.body.entityId : undefined;

    const data = await filesService.uploadFile(req.file, req.user!.sub, entityType, entityId);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getFile(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await filesService.getFileById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function downloadFile(req: Request, res: Response, next: NextFunction) {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    if (!token) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Download token is required');
    }

    const fileId = verifyFileDownloadToken(token);
    if (fileId !== String(req.params.id)) {
      throw new AppError(401, 'INVALID_TOKEN', 'Token does not match file');
    }

    const { record, absolutePath } = await filesService.getFileForDownload(fileId);
    if (!fs.existsSync(absolutePath)) {
      throw new AppError(404, 'NOT_FOUND', 'File content not found');
    }

    res.setHeader('Content-Type', record.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${record.originalName}"`);
    res.sendFile(absolutePath);
  } catch (error) {
    next(error);
  }
}

export async function deleteFile(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await filesService.softDeleteFile(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listFiles(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    const entityType = typeof req.query.entityType === 'string'
      ? (req.query.entityType as FileEntityType)
      : undefined;
    const entityId = typeof req.query.entityId === 'string' ? req.query.entityId : undefined;

    const data = await filesService.listFiles({ page, limit, entityType, entityId });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
