import { Router } from 'express';
import { createExpenseSchema, expenseListQuerySchema, updateExpenseSchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as expensesController from './expenses.controller.js';

export const expensesRouter = Router();

expensesRouter.use(authenticate);

expensesRouter.get(
  '/',
  authorize('expense.view'),
  validateQuery(expenseListQuerySchema),
  expensesController.listExpenses,
);
expensesRouter.post(
  '/',
  authorize('expense.create'),
  validateBody(createExpenseSchema),
  expensesController.createExpense,
);
expensesRouter.get('/:id/print', authorize('expense.print'), expensesController.printExpense);
expensesRouter.get('/:id', authorize('expense.view'), expensesController.getExpense);
expensesRouter.patch(
  '/:id',
  authorize('expense.update'),
  validateBody(updateExpenseSchema),
  expensesController.updateExpense,
);
expensesRouter.delete('/:id', authorize('expense.delete'), expensesController.deleteExpense);
