import { z } from 'zod';

export const systemHealthDataSchema = z.object({
  status: z.enum(['healthy', 'degraded', 'unhealthy']),
  version: z.string(),
  timestamp: z.string(),
  services: z.object({
    database: z.enum(['up', 'down']),
    storage: z.enum(['up', 'down']),
    scheduler: z.enum(['up', 'down']),
  }),
  details: z
    .object({
      pendingJobs: z.number().int(),
      failedJobs: z.number().int(),
      lastBackupAt: z.string().nullable(),
      uploadDirWritable: z.boolean(),
    })
    .optional(),
});

export type SystemHealthData = z.infer<typeof systemHealthDataSchema>;

export const backupStatusSchema = z.object({
  lastBackupAt: z.string().nullable(),
  lastBackupStatus: z.enum(['PENDING', 'RUNNING', 'COMPLETED', 'FAILED']).nullable(),
  lastBackupError: z.string().nullable(),
  nextScheduledAt: z.string().nullable(),
  provider: z.string(),
});

export type BackupStatus = z.infer<typeof backupStatusSchema>;

export const backupTriggerResponseSchema = z.object({
  jobId: z.string(),
  status: z.enum(['PENDING', 'RUNNING']),
  message: z.string(),
});

export type BackupTriggerResponse = z.infer<typeof backupTriggerResponseSchema>;
