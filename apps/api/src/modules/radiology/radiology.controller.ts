import type { NextFunction, Request, Response } from 'express';
import type {
  CreateImagingOrderInput,
  CreateImagingStudyInput,
  ImagingListQuery,
  ImagingReportInput,
  UpdateImagingOrderInput,
} from '@delta-hms/shared';
import { wrapPrintDocument } from '../../utils/print-document.js';
import * as radiologyService from './radiology.service.js';

export async function listImagingStudies(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await radiologyService.listImagingStudies();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createImagingStudy(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await radiologyService.createImagingStudy(req.body as CreateImagingStudyInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listImagingOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: ImagingListQuery }).validatedQuery!;
    const data = await radiologyService.listImagingOrders(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getImagingOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await radiologyService.getImagingOrderById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createImagingOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await radiologyService.createImagingOrder(req.body as CreateImagingOrderInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateImagingOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await radiologyService.updateImagingOrder(String(req.params.id), req.body as UpdateImagingOrderInput);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function submitImagingReport(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await radiologyService.submitImagingReport(String(req.params.id), req.body as ImagingReportInput);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function printImagingOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await radiologyService.getImagingOrderById(String(req.params.id));
    const data = await wrapPrintDocument('imaging-order', order);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
