import { z } from 'zod';

/** PRD §11.4 — min 8 chars, 1 upper, 1 lower, 1 digit */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a digit');

export const emailSchema = z.string().email('Invalid email').max(255);

export const otpCodeSchema = z.string().regex(/^\d{6}$/, 'OTP must be 6 digits');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  email: emailSchema,
  otp: otpCodeSchema,
  newPassword: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export const verifyEmailSchema = z.object({
  email: emailSchema,
  otp: otpCodeSchema,
});

export const resendOtpSchema = z.object({
  email: emailSchema,
  purpose: z.enum(['EMAIL_VERIFICATION', 'PASSWORD_RESET', 'TWO_FACTOR']),
});

export const authUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  status: z.string(),
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
  mustChangePassword: z.boolean(),
});

export const loginResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    accessToken: z.string(),
    user: authUserSchema,
  }),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;

export const healthResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    status: z.string(),
    version: z.string(),
    timestamp: z.string(),
    services: z.object({
      database: z.enum(['up', 'down']),
      storage: z.enum(['up', 'down']),
      scheduler: z.enum(['up', 'down']),
    }),
  }),
});
