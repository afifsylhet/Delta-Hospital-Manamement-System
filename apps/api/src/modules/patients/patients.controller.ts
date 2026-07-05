import type { NextFunction, Request, Response } from 'express';
import type {
  CreatePatientInput,
  PatientExportInput,
  PatientListQuery,
  PatientSearchQuery,
  UpdatePatientInput,
} from '@delta-hms/shared';
import * as patientsService from './patients.service.js';

export async function listPatients(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: PatientListQuery }).validatedQuery!;
    const result = await patientsService.listPatients(query);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function searchPatients(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: PatientSearchQuery }).validatedQuery!;
    const data = await patientsService.searchPatients(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getPatient(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await patientsService.getPatientById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createPatient(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await patientsService.createPatient(req.body as CreatePatientInput);
    res.status(201).json({
      success: true,
      data: result.patient,
      meta: result.warnings.length ? { warnings: result.warnings } : undefined,
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePatient(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await patientsService.updatePatient(
      String(req.params.id),
      req.body as UpdatePatientInput,
    );
    res.json({
      success: true,
      data: result.patient,
      meta: result.warnings.length ? { warnings: result.warnings } : undefined,
    });
  } catch (error) {
    next(error);
  }
}

export async function deletePatient(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await patientsService.deletePatient(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getPatientTimeline(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await patientsService.getPatientTimeline(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function exportPatients(req: Request, res: Response, next: NextFunction) {
  try {
    const csv = await patientsService.exportPatients(req.body as PatientExportInput);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="patients.csv"');
    res.send(csv);
  } catch (error) {
    next(error);
  }
}
