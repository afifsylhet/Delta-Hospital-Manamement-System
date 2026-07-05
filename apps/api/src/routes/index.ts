import type { Express } from 'express';
import { accountingRouter } from '../modules/accounting/accounting.routes.js';
import { authRouter } from '../modules/auth/auth.routes.js';
import { categoriesRouter } from '../modules/categories/categories.routes.js';
import { departmentsRouter } from '../modules/departments/departments.routes.js';
import {
  encountersRouter,
  patientEncountersRouter,
} from '../modules/encounters/encounters.routes.js';
import { doctorsRouter } from '../modules/doctors/doctors.routes.js';
import { expensesRouter } from '../modules/expenses/expenses.routes.js';
import { incomeRouter } from '../modules/income/income.routes.js';
import { invoicesRouter } from '../modules/invoices/invoices.routes.js';
import { patientsRouter } from '../modules/patients/patients.routes.js';
import { paymentsRouter, refundsRouter } from '../modules/payments/payments.routes.js';
import { profitRouter } from '../modules/profit/profit.routes.js';
import { rolesRouter } from '../modules/roles/roles.routes.js';
import { settingsRouter } from '../modules/settings/settings.routes.js';
import { staffRouter } from '../modules/staff/staff.routes.js';
import { systemRouter } from '../modules/system/system.routes.js';

export function registerRoutes(app: Express) {
  app.use('/api/v1', systemRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/staff', staffRouter);
  app.use('/api/v1/roles', rolesRouter);
  app.use('/api/v1/departments', departmentsRouter);
  app.use('/api/v1/settings', settingsRouter);
  app.use('/api/v1/patients', patientsRouter);
  app.use('/api/v1/patients', patientEncountersRouter);
  app.use('/api/v1/doctors', doctorsRouter);
  app.use('/api/v1/encounters', encountersRouter);
  app.use('/api/v1/categories', categoriesRouter);
  app.use('/api/v1/invoices', invoicesRouter);
  app.use('/api/v1/payments', paymentsRouter);
  app.use('/api/v1/refunds', refundsRouter);
  app.use('/api/v1/expenses', expensesRouter);
  app.use('/api/v1/income', incomeRouter);
  app.use('/api/v1/accounting', accountingRouter);
  app.use('/api/v1/profit', profitRouter);
}
