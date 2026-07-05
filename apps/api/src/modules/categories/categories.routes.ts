import { Router } from 'express';
import {
  categoryListQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validateBody } from '../../middleware/validate.js';
import { validateQuery } from '../../middleware/validate-query.js';
import * as categoriesController from './categories.controller.js';

export const categoriesRouter = Router();

categoriesRouter.use(authenticate);

categoriesRouter.get(
  '/',
  authorize('category.view'),
  validateQuery(categoryListQuerySchema),
  categoriesController.listCategories,
);
categoriesRouter.post(
  '/',
  authorize('category.create'),
  validateBody(createCategorySchema),
  categoriesController.createCategory,
);
categoriesRouter.get('/:id', authorize('category.view'), categoriesController.getCategory);
categoriesRouter.patch(
  '/:id',
  authorize('category.update'),
  validateBody(updateCategorySchema),
  categoriesController.updateCategory,
);
categoriesRouter.delete('/:id', authorize('category.delete'), categoriesController.deleteCategory);
