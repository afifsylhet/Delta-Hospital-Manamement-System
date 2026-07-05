import type { NextFunction, Request, Response } from 'express';
import type { SearchQuery } from '@delta-hms/shared';
import * as searchService from './search.service.js';

export async function search(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: SearchQuery }).validatedQuery!;
    const data = await searchService.globalSearch(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function quickActions(req: Request, res: Response, next: NextFunction) {
  try {
    const data = searchService.getQuickActions(req.user!.permissions);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
