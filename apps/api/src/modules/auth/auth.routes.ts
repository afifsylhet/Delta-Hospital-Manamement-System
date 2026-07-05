import { Router } from 'express';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '@delta-hms/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { loginRateLimiter } from '../../middleware/login-rate-limiter.js';
import { validateBody } from '../../middleware/validate.js';
import * as authController from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/login', loginRateLimiter, validateBody(loginSchema), authController.login);
authRouter.post('/refresh', authController.refresh);
authRouter.post('/logout', authenticate, authController.logout);
authRouter.post('/logout-all', authenticate, authController.logoutAll);
authRouter.post('/forgot-password', validateBody(forgotPasswordSchema), authController.forgotPassword);
authRouter.post('/reset-password', validateBody(resetPasswordSchema), authController.resetPassword);
authRouter.post('/change-password', authenticate, validateBody(changePasswordSchema), authController.changePassword);
authRouter.post('/verify-email', validateBody(verifyEmailSchema), authController.verifyEmail);
authRouter.post('/resend-otp', validateBody(resendOtpSchema), authController.resendOtp);
authRouter.get('/sessions', authenticate, authController.listSessions);
authRouter.delete('/sessions/:id', authenticate, authController.revokeSession);
authRouter.get('/me', authenticate, authController.me);
