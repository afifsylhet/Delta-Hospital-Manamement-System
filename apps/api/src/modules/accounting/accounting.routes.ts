import { Router } from 'express';
import { cashBookQuerySchema, closePeriodSchema, profitLossQuerySchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as accountingController from './accounting.controller.js';

export const accountingRouter = Router();

accountingRouter.use(authenticate);

accountingRouter.get(
  '/cash-book',
  authorize('accounting.view'),
  validateQuery(cashBookQuerySchema),
  accountingController.getCashBook,
);
accountingRouter.post(
  '/cash-book/close-day',
  authorize('accounting.update'),
  accountingController.closeCashBookDay,
);
accountingRouter.get('/receivables', authorize('accounting.view'), accountingController.getReceivables);
accountingRouter.get(
  '/profit-loss',
  authorize('accounting.view'),
  validateQuery(profitLossQuerySchema),
  accountingController.getProfitLoss,
);
accountingRouter.post(
  '/periods/close',
  authorize('accounting.update'),
  validateBody(closePeriodSchema),
  accountingController.closePeriod,
);
