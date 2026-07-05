import { z } from 'zod';

export const leaveStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']);
export const leaveTypeSchema = z.enum(['ANNUAL', 'SICK', 'EMERGENCY', 'UNPAID']);

export const createLeaveRequestSchema = z.object({
  type: leaveTypeSchema,
  startDate: z.string().date(),
  endDate: z.string().date(),
  reason: z.string().max(1000).optional().nullable(),
});

export const rejectLeaveRequestSchema = z.object({
  rejectedReason: z.string().min(1).max(500),
});

export const leaveListQuerySchema = z.object({
  userId: z.string().optional(),
  status: leaveStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const leaveBalanceQuerySchema = z.object({
  userId: z.string().optional(),
  year: z.coerce.number().int().optional(),
});

export type CreateLeaveRequestInput = z.infer<typeof createLeaveRequestSchema>;
export type RejectLeaveRequestInput = z.infer<typeof rejectLeaveRequestSchema>;
export type LeaveListQuery = z.infer<typeof leaveListQuerySchema>;
export type LeaveBalanceQuery = z.infer<typeof leaveBalanceQuerySchema>;
