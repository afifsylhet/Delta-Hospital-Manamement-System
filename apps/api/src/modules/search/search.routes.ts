import { Router } from 'express';
import { searchQuerySchema } from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as searchController from './search.controller.js';

export const searchRouter = Router();

searchRouter.use(authenticate);

searchRouter.get('/quick-actions', searchController.quickActions);
searchRouter.get('/', validateQuery(searchQuerySchema), searchController.search);
