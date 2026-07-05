import type { NextFunction, Request, Response } from 'express';
import * as dashboardService from './dashboard.service.js';

export async function getDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await dashboardService.getDashboardOverview(req.user!.sub, req.user!.roles);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getKpis(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await dashboardService.getDashboardKpis(req.user!.roles);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getActionItems(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await dashboardService.getActionItems(req.user!.roles);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
