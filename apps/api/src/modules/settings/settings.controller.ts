import type { NextFunction, Request, Response } from 'express';
import * as settingsService from './settings.service.js';

export async function getHospital(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.getHospitalSettings();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function patchHospital(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.updateHospitalSettings(req.body);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getSystem(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.getSystemSettings();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function patchSystem(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.updateSystemSettings(req.body);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function uploadLogo(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.uploadLogoFromFile(req.file);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
