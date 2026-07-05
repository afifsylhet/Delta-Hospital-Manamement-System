import type { NextFunction, Request, Response } from 'express';
import type {
  CreateDepartmentInput,
  DepartmentListQuery,
  UpdateDepartmentInput,
} from '@delta-hms/shared';
import * as departmentsService from './departments.service.js';

export async function listDepartments(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: DepartmentListQuery }).validatedQuery ?? {
      activeOnly: false,
    };
    const data = await departmentsService.listDepartments(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await departmentsService.getDepartmentById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await departmentsService.createDepartment(req.body as CreateDepartmentInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await departmentsService.updateDepartment(
      String(req.params.id),
      req.body as UpdateDepartmentInput,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function deleteDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await departmentsService.deleteDepartment(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
