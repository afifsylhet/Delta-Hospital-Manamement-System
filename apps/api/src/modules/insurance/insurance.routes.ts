import { Router } from 'express';
import {
  createInsuranceClaimSchema,
  insuranceClaimListQuerySchema,
  updateInsuranceClaimSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as insuranceController from './insurance.controller.js';

export const insuranceProvidersRouter = Router();
export const insuranceClaimsRouter = Router();

insuranceProvidersRouter.use(authenticate);
insuranceClaimsRouter.use(authenticate);

insuranceProvidersRouter.get('/', authorize('insurance.view'), insuranceController.listProviders);

insuranceClaimsRouter.get(
  '/',
  authorize('insurance.view'),
  validateQuery(insuranceClaimListQuerySchema),
  insuranceController.listClaims,
);
insuranceClaimsRouter.post(
  '/',
  authorize('insurance.create'),
  validateBody(createInsuranceClaimSchema),
  insuranceController.createClaim,
);
insuranceClaimsRouter.get('/:id', authorize('insurance.view'), insuranceController.getClaim);
insuranceClaimsRouter.patch(
  '/:id',
  authorize('insurance.update'),
  validateBody(updateInsuranceClaimSchema),
  insuranceController.updateClaim,
);
