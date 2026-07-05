import { z } from 'zod';

export const reportTypeSchema = z.enum([
  'profit-loss',
  'profit-ledger',
  'invoice-summary',
  'pharmacy-stock',
  'lab-volume',
  'patient-demographics',
  'doctor-performance',
  'bed-occupancy',
  'receivables-aging',
  'audit-summary',
]);

export const reportQuerySchema = z.object({
  from: z.string().date().optional(),
  to: z.string().date().optional(),
});

export const reportExportSchema = z.object({
  format: z.enum(['csv', 'json']).optional().default('csv'),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
});

export type ReportType = z.infer<typeof reportTypeSchema>;
export type ReportQuery = z.infer<typeof reportQuerySchema>;
export type ReportExportInput = z.infer<typeof reportExportSchema>;
