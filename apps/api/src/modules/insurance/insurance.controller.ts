import type { NextFunction, Request, Response } from 'express';
import type {
  CreateInsuranceClaimInput,
  InsuranceClaimListQuery,
  UpdateInsuranceClaimInput,
} from '@delta-hms/shared';
import * as insuranceService from './insurance.service.js';

export async function listProviders(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await insuranceService.listInsuranceProviders();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listClaims(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: InsuranceClaimListQuery }).validatedQuery!;
    const data = await insuranceService.listInsuranceClaims(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getClaim(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await insuranceService.getInsuranceClaimById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createClaim(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await insuranceService.createInsuranceClaim(req.body as CreateInsuranceClaimInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateClaim(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await insuranceService.updateInsuranceClaim(
      String(req.params.id),
      req.body as UpdateInsuranceClaimInput,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
