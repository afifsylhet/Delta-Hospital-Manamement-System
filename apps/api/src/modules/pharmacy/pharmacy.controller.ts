import type { NextFunction, Request, Response } from 'express';
import type {
  CreateMedicineInput,
  CreateSupplierInput,
  MedicineListQuery,
  StockAdjustInput,
  StockInInput,
} from '@delta-hms/shared';
import * as pharmacyService from './pharmacy.service.js';

export async function listMedicines(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: MedicineListQuery }).validatedQuery!;
    const data = await pharmacyService.listMedicines(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createMedicine(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await pharmacyService.createMedicine(req.body as CreateMedicineInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getMedicineBatches(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await pharmacyService.getMedicineBatches(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function stockIn(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await pharmacyService.stockIn(String(req.params.id), req.body as StockInInput, req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function adjustStock(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await pharmacyService.adjustStock(req.body as StockAdjustInput, req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listSuppliers(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await pharmacyService.listSuppliers();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createSupplier(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await pharmacyService.createSupplier(req.body as CreateSupplierInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getAlerts(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await pharmacyService.getPharmacyAlerts();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
