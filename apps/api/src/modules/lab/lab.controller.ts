import type { NextFunction, Request, Response } from 'express';
import type {
  CompleteLabOrderInput,
  CreateLabOrderInput,
  CreateLabTestInput,
  LabListQuery,
  LabResultInput,
  UpdateLabOrderInput,
} from '@delta-hms/shared';
import { prisma } from '@delta-hms/database';
import * as labService from './lab.service.js';

export async function listLabTests(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await labService.listLabTests();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createLabTest(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await labService.createLabTest(req.body as CreateLabTestInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listLabOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: LabListQuery }).validatedQuery!;
    const data = await labService.listLabOrders(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getLabOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await labService.getLabOrderById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createLabOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await labService.createLabOrder(req.body as CreateLabOrderInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateLabOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await labService.updateLabOrder(String(req.params.id), req.body as UpdateLabOrderInput);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function recordLabResults(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await labService.recordLabResults(String(req.params.id), req.body as LabResultInput);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function completeLabOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await labService.completeLabOrder(String(req.params.id), req.body as CompleteLabOrderInput);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function printLabOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await labService.getLabOrderById(String(req.params.id));
    const settings = await prisma.hospitalSettings.findUnique({ where: { id: 'singleton' } });
    res.json({ success: true, data: { hospital: settings, order } });
  } catch (error) {
    next(error);
  }
}
