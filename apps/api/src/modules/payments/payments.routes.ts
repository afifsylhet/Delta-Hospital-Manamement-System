import { Router } from 'express';
import { createPaymentSchema, createRefundSchema, paymentListQuerySchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as paymentsController from './payments.controller.js';

export const paymentsRouter = Router();
export const refundsRouter = Router();

paymentsRouter.use(authenticate);
refundsRouter.use(authenticate);

paymentsRouter.get(
  '/outstanding',
  authorize('payment.view'),
  paymentsController.getOutstanding,
);
paymentsRouter.get(
  '/daily-summary',
  authorize('payment.view'),
  paymentsController.getDailySummary,
);
paymentsRouter.get(
  '/',
  authorize('payment.view'),
  validateQuery(paymentListQuerySchema),
  paymentsController.listPayments,
);
paymentsRouter.post(
  '/',
  authorize('payment.create'),
  validateBody(createPaymentSchema),
  paymentsController.createPayment,
);
paymentsRouter.get('/:id/print', authorize('payment.print'), paymentsController.printPayment);

refundsRouter.post(
  '/',
  authorize('refund.create'),
  validateBody(createRefundSchema),
  paymentsController.createRefund,
);
refundsRouter.post(
  '/:id/approve',
  authorize('refund.approve'),
  paymentsController.approveRefund,
);
