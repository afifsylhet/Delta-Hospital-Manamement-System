import bcrypt from 'bcrypt';
import { passwordSchema } from '@delta-hms/shared';
import { env } from '../config/env.js';
import { AppError } from '../middleware/error-handler.js';

export async function hashPassword(password: string): Promise<string> {
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.error.errors[0]?.message ?? 'Invalid password');
  }
  return bcrypt.hash(password, env.BCRYPT_ROUNDS);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function assertPasswordNotInHistory(
  userId: string,
  newPassword: string,
  historyHashes: string[],
): Promise<void> {
  for (const oldHash of historyHashes) {
    if (await bcrypt.compare(newPassword, oldHash)) {
      throw new AppError(400, 'PASSWORD_REUSED', 'Cannot reuse a recent password');
    }
  }

  void userId;
}
