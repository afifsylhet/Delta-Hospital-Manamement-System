import type { NextFunction, Request, Response } from 'express';
import type { CreateDoctorInput, DoctorListQuery, UpdateDoctorInput } from '@delta-hms/shared';
import * as doctorsService from './doctors.service.js';

export async function listDoctors(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: DoctorListQuery }).validatedQuery!;
    const result = await doctorsService.listDoctors(query);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getDoctor(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await doctorsService.getDoctorById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createDoctor(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await doctorsService.createDoctor(req.body as CreateDoctorInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateDoctor(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await doctorsService.updateDoctor(String(req.params.id), req.body as UpdateDoctorInput);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function deleteDoctor(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await doctorsService.deleteDoctor(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getDoctorStats(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await doctorsService.getDoctorStats(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
