import type { NextFunction, Request, Response } from 'express';
import type { ReportExportInput, ReportQuery } from '@delta-hms/shared';
import * as reportsService from './reports.service.js';

export async function listReports(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = reportsService.listReportTypes();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getReport(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: ReportQuery }).validatedQuery ?? {};
    const data = await reportsService.getReport(String(req.params.type), query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function exportReport(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await reportsService.exportReport(String(req.params.type), req.body as ReportExportInput);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
