import type { NextFunction, Request, Response } from 'express';
import type { CreateStaffInput, StaffListQuery, UpdateStaffInput } from '@delta-hms/shared';
import * as staffService from './staff.service.js';

export async function listStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery: StaffListQuery }).validatedQuery;
    const result = await staffService.listStaff(query);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await staffService.getStaffById(String(req.params.id));
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function createStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await staffService.createStaff(req.body as CreateStaffInput);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function updateStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await staffService.updateStaff(String(req.params.id), req.body as UpdateStaffInput);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function deleteStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await staffService.deleteStaff(String(req.params.id));
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function activateStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await staffService.activateStaff(String(req.params.id));
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function deactivateStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await staffService.deactivateStaff(String(req.params.id));
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getStaffActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await staffService.getStaffActivity(String(req.params.id));
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
