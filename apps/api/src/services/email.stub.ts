import { logger } from '../utils/logger.js';

export async function sendOtpEmail(to: string, otp: string, purpose: string): Promise<void> {
  // Stub: log OTP in development until SMTP is configured (M25)
  logger.info({ to, purpose, otp }, '[EMAIL STUB] OTP sent');
}

export async function sendPasswordChangedEmail(to: string): Promise<void> {
  logger.info({ to }, '[EMAIL STUB] Password changed notification');
}

export async function sendNewLoginEmail(to: string, ip: string, userAgent: string): Promise<void> {
  logger.info({ to, ip, userAgent }, '[EMAIL STUB] New login notification');
}
