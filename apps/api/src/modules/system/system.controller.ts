import type { NextFunction, Request, Response } from 'express';
import * as systemService from './system.service.js';

export async function getHealth(req: Request, res: Response, next: NextFunction) {
  try {
    const data = req.user
      ? await systemService.getDetailedHealth()
      : await systemService.getPublicHealth();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getBackupStatus(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await systemService.getBackupStatus();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function triggerBackup(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await systemService.triggerBackup(req.user!.sub);
    res.status(202).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
