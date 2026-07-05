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
import { labOrdersRouter, labTestsRouter } from '../modules/lab/lab.routes.js';
import { medicinesRouter, pharmacyAlertsRouter, suppliersRouter } from '../modules/pharmacy/pharmacy.routes.js';
import { prescriptionsRouter } from '../modules/prescriptions/prescriptions.routes.js';
import { imagingOrdersRouter, imagingStudiesRouter } from '../modules/radiology/radiology.routes.js';
import { admissionsRouter, bedsRouter, wardsRouter } from '../modules/admissions/admissions.routes.js';
import { insuranceClaimsRouter, insuranceProvidersRouter } from '../modules/insurance/insurance.routes.js';
import { auditRouter } from '../modules/audit/audit.routes.js';
import { leaveBalancesRouter, leaveRequestsRouter } from '../modules/leave/leave.routes.js';
import { notificationsRouter } from '../modules/notifications/notifications.routes.js';
import { schedulesRouter } from '../modules/schedules/schedules.routes.js';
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
  app.use('/api/v1/medicines', medicinesRouter);
  app.use('/api/v1/suppliers', suppliersRouter);
  app.use('/api/v1/pharmacy', pharmacyAlertsRouter);
  app.use('/api/v1/prescriptions', prescriptionsRouter);
  app.use('/api/v1/lab-tests', labTestsRouter);
  app.use('/api/v1/lab-orders', labOrdersRouter);
  app.use('/api/v1/imaging-studies', imagingStudiesRouter);
  app.use('/api/v1/imaging-orders', imagingOrdersRouter);
  app.use('/api/v1/wards', wardsRouter);
  app.use('/api/v1/beds', bedsRouter);
  app.use('/api/v1/admissions', admissionsRouter);
  app.use('/api/v1/insurance-providers', insuranceProvidersRouter);
  app.use('/api/v1/insurance-claims', insuranceClaimsRouter);
  app.use('/api/v1/schedules', schedulesRouter);
  app.use('/api/v1/leave-requests', leaveRequestsRouter);
  app.use('/api/v1/leave-balances', leaveBalancesRouter);
  app.use('/api/v1/notifications', notificationsRouter);
  app.use('/api/v1/audit-logs', auditRouter);
}
