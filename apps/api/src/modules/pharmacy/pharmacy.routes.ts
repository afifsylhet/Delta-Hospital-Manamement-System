import { Router } from 'express';
import {
  createMedicineSchema,
  createSupplierSchema,
  medicineListQuerySchema,
  stockAdjustSchema,
  stockInSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as pharmacyController from './pharmacy.controller.js';

export const medicinesRouter = Router();
export const suppliersRouter = Router();
export const pharmacyAlertsRouter = Router();

medicinesRouter.use(authenticate);
suppliersRouter.use(authenticate);
pharmacyAlertsRouter.use(authenticate);

medicinesRouter.get(
  '/',
  authorize('pharmacy.view'),
  validateQuery(medicineListQuerySchema),
  pharmacyController.listMedicines,
);
medicinesRouter.post(
  '/',
  authorize('pharmacy.create'),
  validateBody(createMedicineSchema),
  pharmacyController.createMedicine,
);
medicinesRouter.post(
  '/adjust',
  authorize('pharmacy.update'),
  validateBody(stockAdjustSchema),
  pharmacyController.adjustStock,
);
medicinesRouter.get('/:id/batches', authorize('pharmacy.view'), pharmacyController.getMedicineBatches);
medicinesRouter.post(
  '/:id/stock-in',
  authorize('pharmacy.update'),
  validateBody(stockInSchema),
  pharmacyController.stockIn,
);

suppliersRouter.get('/', authorize('pharmacy.view'), pharmacyController.listSuppliers);
suppliersRouter.post(
  '/',
  authorize('pharmacy.create'),
  validateBody(createSupplierSchema),
  pharmacyController.createSupplier,
);

pharmacyAlertsRouter.get('/alerts', authorize('pharmacy.view'), pharmacyController.getAlerts);
