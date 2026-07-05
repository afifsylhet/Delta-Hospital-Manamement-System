import { z } from 'zod';
import { emailSchema } from './auth.js';

export const updateHospitalSettingsSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  address: z.string().max(500).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  email: emailSchema.optional().nullable(),
  license: z.string().max(100).optional().nullable(),
  currency: z.string().length(3).optional(),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']).optional(),
  taxPercent: z.coerce.number().min(0).max(100).optional(),
  invoicePrefix: z.string().min(1).max(10).optional(),
  voucherPrefix: z.string().min(1).max(10).optional(),
});

export const updateSystemSettingsSchema = z.object({
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
  expiryWarningDays: z.coerce.number().int().min(1).optional(),
  revisitWindowDays: z.coerce.number().int().min(1).optional(),
  idleTimeoutMinutes: z.coerce.number().int().min(5).max(480).optional(),
  themeDefault: z.enum(['light', 'dark', 'system']).optional(),
  otpExpiryMinutes: z.coerce.number().int().min(5).max(60).optional(),
  smtpHost: z.string().max(255).optional().nullable(),
  smtpPort: z.coerce.number().int().min(1).max(65535).optional().nullable(),
  smtpUser: z.string().max(255).optional().nullable(),
  smtpPass: z.string().max(255).optional().nullable(),
  emailFrom: emailSchema.optional().nullable(),
  developerFooterWebsite: z.string().url().optional().nullable(),
  developerFooterEmail: emailSchema.optional().nullable(),
});

export const hospitalSettingsSchema = z.object({
  id: z.string(),
  name: z.string(),
  logoUrl: z.string().nullable(),
  address: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  license: z.string().nullable(),
  currency: z.string(),
  dateFormat: z.string(),
  taxPercent: z.number(),
  invoicePrefix: z.string(),
  voucherPrefix: z.string(),
});

export const systemSettingsSchema = z.object({
  lowStockThreshold: z.number(),
  expiryWarningDays: z.number(),
  revisitWindowDays: z.number(),
  idleTimeoutMinutes: z.number(),
  themeDefault: z.string(),
  otpExpiryMinutes: z.number(),
  smtpHost: z.string().nullable(),
  smtpPort: z.number().nullable(),
  smtpUser: z.string().nullable(),
  smtpConfigured: z.boolean(),
  emailFrom: z.string().nullable(),
  developerFooterWebsite: z.string().nullable(),
  developerFooterEmail: z.string().nullable(),
  developerFooterLocked: z.boolean(),
});

export type UpdateHospitalSettingsInput = z.infer<typeof updateHospitalSettingsSchema>;
export type UpdateSystemSettingsInput = z.infer<typeof updateSystemSettingsSchema>;
export type HospitalSettings = z.infer<typeof hospitalSettingsSchema>;
export type SystemSettings = z.infer<typeof systemSettingsSchema>;
