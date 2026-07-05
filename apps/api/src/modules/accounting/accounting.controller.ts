import type { NextFunction, Request, Response } from 'express';
import type { CashBookQuery, ClosePeriodInput, ProfitLossQuery } from '@delta-hms/shared';
import * as accountingService from './accounting.service.js';

export async function getCashBook(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: CashBookQuery }).validatedQuery ?? {};
    const data = await accountingService.getCashBook(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function closeCashBookDay(req: Request, res: Response, next: NextFunction) {
  try {
    const date = (req.body as { date?: string }).date ?? new Date().toISOString().slice(0, 10);
    const data = await accountingService.closeCashBookDay(date);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getReceivables(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await accountingService.getReceivables();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getProfitLoss(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: ProfitLossQuery }).validatedQuery ?? {};
    const data = await accountingService.getProfitLoss(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function closePeriod(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await accountingService.closePeriod(req.body as ClosePeriodInput, req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
