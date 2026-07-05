import { z } from 'zod';

export const importEntitySchema = z.enum(['patients', 'medicines', 'lab-tests', 'categories']);

export const importPreviewSchema = z.object({
  csv: z.string().min(1),
});

export const importCommitSchema = z.object({
  rows: z.array(z.record(z.unknown())).min(1),
});

export type ImportEntity = z.infer<typeof importEntitySchema>;
export type ImportPreviewInput = z.infer<typeof importPreviewSchema>;
export type ImportCommitInput = z.infer<typeof importCommitSchema>;
