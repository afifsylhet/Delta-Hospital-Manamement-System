import { Router } from 'express';
import { getHealth } from './system.controller.js';

export const systemRouter = Router();

systemRouter.get('/health', getHealth);
