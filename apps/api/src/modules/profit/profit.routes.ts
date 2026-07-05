import { Router } from 'express';
import {
  createSalaryDisbursementSchema,
  createWithdrawalSchema,
  profitTransactionQuerySchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as profitController from './profit.controller.js';

export const profitRouter = Router();

profitRouter.use(authenticate);

profitRouter.get('/balance', authorize('profit.view'), profitController.getBalance);
profitRouter.get('/summary', authorize('profit.view'), profitController.getSummary);
profitRouter.get(
  '/transactions',
  authorize('profit.view'),
  validateQuery(profitTransactionQuerySchema),
  profitController.listTransactions,
);
profitRouter.post(
  '/withdrawals',
  authorize('profit.withdraw'),
  validateBody(createWithdrawalSchema),
  profitController.createWithdrawal,
);
profitRouter.post(
  '/salary-disbursements',
  authorize('profit.disburse'),
  validateBody(createSalaryDisbursementSchema),
  profitController.createSalaryDisbursement,
);
