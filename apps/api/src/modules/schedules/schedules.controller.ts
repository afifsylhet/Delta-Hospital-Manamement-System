import type { NextFunction, Request, Response } from 'express';
import type { BulkScheduleInput, CreateScheduleInput, ScheduleListQuery } from '@delta-hms/shared';
import * as schedulesService from './schedules.service.js';

export async function listSchedules(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: ScheduleListQuery }).validatedQuery ?? {};
    const data = await schedulesService.listSchedules(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await schedulesService.createSchedule(req.body as CreateScheduleInput, req.user!.sub);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function bulkUpdateSchedules(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await schedulesService.bulkUpsertSchedules(req.body as BulkScheduleInput, req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function deleteSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await schedulesService.deleteSchedule(String(req.params.id), req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
