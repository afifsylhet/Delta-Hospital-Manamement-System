import { z } from 'zod';

export const billingCategoryTypeSchema = z.enum(['INCOME', 'EXPENSE']);

export const createCategorySchema = z.object({
  type: billingCategoryTypeSchema,
  name: z.string().min(1).max(100),
  code: z
    .string()
    .min(1)
    .max(20)
    .regex(/^[A-Z0-9_]+$/, 'Code must be uppercase letters, numbers, or underscores'),
  defaultPrice: z.number().min(0).optional().default(0),
  allowDiscount: z.boolean().optional().default(false),
  maxDiscount: z.number().min(0).max(100).optional().default(0),
  requireRemarks: z.boolean().optional().default(false),
});

export const updateCategorySchema = createCategorySchema.partial();

export const categoryListQuerySchema = z.object({
  q: z.string().optional(),
  type: billingCategoryTypeSchema.optional(),
});

export const categorySchema = z.object({
  id: z.string(),
  type: billingCategoryTypeSchema,
  name: z.string(),
  code: z.string(),
  defaultPrice: z.number(),
  allowDiscount: z.boolean(),
  maxDiscount: z.number(),
  requireRemarks: z.boolean(),
  itemCount: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryListQuery = z.infer<typeof categoryListQuerySchema>;
export type BillingCategory = z.infer<typeof categorySchema>;
