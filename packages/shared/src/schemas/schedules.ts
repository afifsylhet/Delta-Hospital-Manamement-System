import { z } from 'zod';

export const createScheduleSchema = z.object({
  userId: z.string().min(1),
  date: z.string().date(),
  shiftTemplateId: z.string().min(1),
  departmentId: z.string().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const bulkScheduleSchema = z.object({
  schedules: z.array(createScheduleSchema).min(1),
});

export const scheduleListQuerySchema = z.object({
  startDate: z.string().date().optional(),
  endDate: z.string().date().optional(),
  departmentId: z.string().optional(),
  userId: z.string().optional(),
});

export type CreateScheduleInput = z.infer<typeof createScheduleSchema>;
export type BulkScheduleInput = z.infer<typeof bulkScheduleSchema>;
export type ScheduleListQuery = z.infer<typeof scheduleListQuerySchema>;
