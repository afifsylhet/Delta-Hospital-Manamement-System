import type { NextFunction, Request, Response } from 'express';
import type { CategoryListQuery, CreateCategoryInput, UpdateCategoryInput } from '@delta-hms/shared';
import * as categoriesService from './categories.service.js';

export async function listCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: CategoryListQuery }).validatedQuery ?? {};
    const data = await categoriesService.listCategories(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await categoriesService.getCategoryById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await categoriesService.createCategory(req.body as CreateCategoryInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await categoriesService.updateCategory(
      String(req.params.id),
      req.body as UpdateCategoryInput,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await categoriesService.deleteCategory(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
