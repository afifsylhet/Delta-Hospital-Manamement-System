import type { NextFunction, Request, Response } from 'express';
import type { CreateExpenseInput, ExpenseListQuery, UpdateExpenseInput } from '@delta-hms/shared';
import { wrapPrintDocument } from '../../utils/print-document.js';
import * as expensesService from './expenses.service.js';

export async function listExpenses(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: ExpenseListQuery }).validatedQuery!;
    const result = await expensesService.listExpenses(query);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function createExpense(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await expensesService.createExpense(req.body as CreateExpenseInput, req.user!.sub);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateExpense(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await expensesService.updateExpense(String(req.params.id), req.body as UpdateExpenseInput);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function deleteExpense(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await expensesService.deleteExpense(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getExpense(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await expensesService.getExpenseById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function printExpense(req: Request, res: Response, next: NextFunction) {
  try {
    const expense = await expensesService.getExpenseById(String(req.params.id));
    const data = await wrapPrintDocument('expense', expense, {
      voucherNumber: expense.voucherNumber,
      amount: expense.amount,
      paidTo: expense.paidTo,
      date: expense.date,
    });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
