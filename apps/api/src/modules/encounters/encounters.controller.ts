import type { NextFunction, Request, Response } from 'express';
import type {
  CreateClinicalNoteInput,
  CreateDiagnosisInput,
  CreateEncounterInput,
  EncounterListQuery,
  UpdateEncounterInput,
  VitalSignInput,
} from '@delta-hms/shared';
import * as encountersService from './encounters.service.js';

export async function listEncounters(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: EncounterListQuery }).validatedQuery!;
    const result = await encountersService.listEncounters(query);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function listPatientEncounters(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await encountersService.listPatientEncounters(String(req.params.patientId));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getEncounter(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await encountersService.getEncounterById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createEncounter(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await encountersService.createEncounter(req.body as CreateEncounterInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateEncounter(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await encountersService.updateEncounter(
      String(req.params.id),
      req.body as UpdateEncounterInput,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function addVitals(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await encountersService.addVitals(String(req.params.id), req.body as VitalSignInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function addNote(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await encountersService.addNote(
      String(req.params.id),
      req.user!.sub,
      req.body as CreateClinicalNoteInput,
    );
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function addDiagnosis(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await encountersService.addDiagnosis(
      String(req.params.id),
      req.body as CreateDiagnosisInput,
    );
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function signEncounter(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await encountersService.signEncounter(String(req.params.id), req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
