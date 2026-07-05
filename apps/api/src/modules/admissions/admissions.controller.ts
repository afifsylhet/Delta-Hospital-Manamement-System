import type { NextFunction, Request, Response } from 'express';
import type {
  AdmissionListQuery,
  BedAvailabilityQuery,
  CreateAdmissionInput,
  DischargeAdmissionInput,
  TransferAdmissionInput,
} from '@delta-hms/shared';
import * as admissionsService from './admissions.service.js';

export async function listWards(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await admissionsService.listWards();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listBeds(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await admissionsService.listBeds();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getBedAvailability(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: BedAvailabilityQuery }).validatedQuery!;
    const data = await admissionsService.getBedAvailability(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getOccupancy(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await admissionsService.getOccupancySummary();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listAdmissions(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: AdmissionListQuery }).validatedQuery!;
    const data = await admissionsService.listAdmissions(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getAdmission(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await admissionsService.getAdmissionById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createAdmission(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await admissionsService.createAdmission(req.body as CreateAdmissionInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function transferAdmission(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await admissionsService.transferAdmission(
      String(req.params.id),
      req.body as TransferAdmissionInput,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function dischargeAdmission(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await admissionsService.dischargeAdmission(
      String(req.params.id),
      req.body as DischargeAdmissionInput,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
