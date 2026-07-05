import { Router } from 'express';
import { createManualIncomeSchema, incomeListQuerySchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as incomeController from './income.controller.js';

export const incomeRouter = Router();

incomeRouter.use(authenticate);

incomeRouter.get(
  '/summary',
  authorize('income.view'),
  incomeController.getIncomeSummary,
);
incomeRouter.get(
  '/',
  authorize('income.view'),
  validateQuery(incomeListQuerySchema),
  incomeController.listIncome,
);
incomeRouter.post(
  '/manual',
  authorize('income.create'),
  validateBody(createManualIncomeSchema),
  incomeController.createManualIncome,
);
