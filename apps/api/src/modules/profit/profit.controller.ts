import type { NextFunction, Request, Response } from 'express';
import type {
  CreateSalaryDisbursementInput,
  CreateWithdrawalInput,
  ProfitTransactionQuery,
} from '@delta-hms/shared';
import * as profitService from './profit.service.js';

export async function getBalance(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await profitService.getCurrentBalance();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getSummary(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await profitService.getSummary();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listTransactions(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: ProfitTransactionQuery }).validatedQuery!;
    const data = await profitService.listTransactions(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createWithdrawal(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await profitService.createWithdrawal(req.body as CreateWithdrawalInput, req.user!.sub);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createSalaryDisbursement(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await profitService.createSalaryDisbursement(
      req.body as CreateSalaryDisbursementInput,
      req.user!.sub,
    );
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
