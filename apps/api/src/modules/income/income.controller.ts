import type { NextFunction, Request, Response } from 'express';
import type { CreateManualIncomeInput, IncomeListQuery } from '@delta-hms/shared';
import * as incomeService from './income.service.js';

export async function listIncome(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: IncomeListQuery }).validatedQuery!;
    const result = await incomeService.listIncome(query);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function createManualIncome(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await incomeService.createManualIncome(req.body as CreateManualIncomeInput, req.user!.sub);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getIncomeSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const from = typeof req.query.from === 'string' ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' ? req.query.to : undefined;
    const data = await incomeService.getIncomeSummary(from, to);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
