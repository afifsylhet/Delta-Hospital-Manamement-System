import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as dashboardController from './dashboard.controller.js';

export const dashboardRouter = Router();

dashboardRouter.use(authenticate);

dashboardRouter.get('/', dashboardController.getDashboard);
dashboardRouter.get('/kpis', dashboardController.getKpis);
dashboardRouter.get('/action-items', dashboardController.getActionItems);
