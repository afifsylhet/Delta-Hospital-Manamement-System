import type { NextFunction, Request, Response } from 'express';
import type {
  CreatePrescriptionInput,
  DispensePrescriptionInput,
  PrescriptionListQuery,
} from '@delta-hms/shared';
import { prisma } from '@delta-hms/database';
import * as prescriptionsService from './prescriptions.service.js';

export async function listPrescriptions(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: PrescriptionListQuery }).validatedQuery!;
    const data = await prescriptionsService.listPrescriptions(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getPrescription(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await prescriptionsService.getPrescriptionById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createPrescription(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await prescriptionsService.createPrescription(req.body as CreatePrescriptionInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function dispensePrescription(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await prescriptionsService.dispensePrescription(
      String(req.params.id),
      req.body as DispensePrescriptionInput,
      req.user!.sub,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function printPrescription(req: Request, res: Response, next: NextFunction) {
  try {
    const rx = await prescriptionsService.getPrescriptionById(String(req.params.id));
    const settings = await prisma.hospitalSettings.findUnique({ where: { id: 'singleton' } });
    res.json({ success: true, data: { hospital: settings, prescription: rx } });
  } catch (error) {
    next(error);
  }
}
