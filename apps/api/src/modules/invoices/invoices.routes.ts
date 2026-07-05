import { Router } from 'express';
import {
  createInvoiceSchema,
  invoiceListQuerySchema,
  voidInvoiceSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as invoicesController from './invoices.controller.js';

export const invoicesRouter = Router();

invoicesRouter.use(authenticate);

invoicesRouter.get(
  '/',
  authorize('invoice.view'),
  validateQuery(invoiceListQuerySchema),
  invoicesController.listInvoices,
);
invoicesRouter.post(
  '/calculate',
  authorize('invoice.create'),
  validateBody(createInvoiceSchema),
  invoicesController.calculateInvoice,
);
invoicesRouter.post(
  '/',
  authorize('invoice.create'),
  validateBody(createInvoiceSchema),
  invoicesController.createInvoice,
);
invoicesRouter.get('/:id/print', authorize('invoice.print'), invoicesController.printInvoice);
invoicesRouter.get('/:id', authorize('invoice.view'), invoicesController.getInvoice);
invoicesRouter.post(
  '/:id/void',
  authorize('invoice.void'),
  validateBody(voidInvoiceSchema),
  invoicesController.voidInvoice,
);
