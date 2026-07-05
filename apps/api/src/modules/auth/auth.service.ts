import { prisma, type OtpPurpose, type UserStatus } from '@delta-hms/database';
import type { AuthUser } from '@delta-hms/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/error-handler.js';
import {
  sendNewLoginEmail,
  sendOtpEmail,
  sendPasswordChangedEmail,
} from '../../services/email.stub.js';
import { generateOtpCode, generateSecureToken, hashOtp, hashToken } from '../../utils/crypto.js';
import { addDuration } from '../../utils/duration.js';
import { signAccessToken } from '../../utils/jwt.js';
import {
  assertPasswordNotInHistory,
  comparePassword,
  hashPassword,
} from '../../utils/password.js';
import { logger } from '../../utils/logger.js';
import { writeAuditLog } from '../../utils/audit-log.js';

interface ClientMeta {
  ipAddress?: string;
  userAgent?: string;
}

interface LoginResult {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: AuthUser;
}

async function loadUserRolesAndPermissions(userId: string) {
  const userRoles = await prisma.userRole.findMany({
    where: { userId },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
    },
  });

  const roles = userRoles.map((ur) => ur.role.code);
  const permissions = [
    ...new Set(
      userRoles.flatMap((ur) => ur.role.permissions.map((rp) => rp.permission.code)),
    ),
  ];

  return { roles, permissions };
}

function toAuthUser(
  user: {
    id: string;
    email: string;
    name: string;
    status: UserStatus;
    mustChangePassword: boolean;
  },
  roles: string[],
  permissions: string[],
): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    status: user.status,
    roles,
    permissions,
    mustChangePassword: user.mustChangePassword,
  };
}

async function createSession(
  userId: string,
  roles: string[],
  permissions: string[],
  user: { id: string; email: string; name: string; status: UserStatus; mustChangePassword: boolean },
  meta: ClientMeta,
  rememberMe: boolean,
): Promise<LoginResult> {
  const refreshTokenRaw = generateSecureToken();
  const tokenHash = hashToken(refreshTokenRaw);
  const refreshExpiresIn = rememberMe ? '30d' : env.JWT_REFRESH_EXPIRES_IN;
  const expiresAt = addDuration(new Date(), refreshExpiresIn);

  const session = await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    },
  });

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    name: user.name,
    roles,
    permissions,
    sid: session.id,
  });

  return {
    accessToken,
    refreshToken: refreshTokenRaw,
    refreshExpiresAt: expiresAt,
    user: toAuthUser(user, roles, permissions),
  };
}

export async function login(
  email: string,
  password: string,
  rememberMe: boolean,
  meta: ClientMeta,
): Promise<LoginResult> {
  const user = await prisma.user.findFirst({
    where: { email: email.toLowerCase(), deletedAt: null },
  });

  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (user.status === 'INACTIVE') {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'Account is not active');
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError(423, 'ACCOUNT_LOCKED', 'Account is temporarily locked. Try again later.');
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    const lockedUntil =
      attempts >= env.LOCKOUT_MAX_ATTEMPTS
        ? addDuration(new Date(), `${env.LOCKOUT_DURATION_MINUTES}m`)
        : null;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: attempts,
        lockedUntil,
        status: lockedUntil ? 'LOCKED' : user.status,
      },
    });

    logger.warn({ userId: user.id, attempts }, 'Failed login attempt');
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (!user.emailVerifiedAt) {
    throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email before signing in');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
      status: 'ACTIVE',
    },
  });

  const { roles, permissions } = await loadUserRolesAndPermissions(user.id);
  const result = await createSession(user.id, roles, permissions, user, meta, rememberMe);

  if (meta.ipAddress) {
    await sendNewLoginEmail(user.email, meta.ipAddress, meta.userAgent ?? 'unknown');
  }

  await writeAuditLog({
    userId: user.id,
    action: 'LOGIN',
    module: 'auth',
    entityType: 'User',
    entityId: user.id,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return result;
}

export async function refresh(refreshToken: string, meta: ClientMeta) {
  const tokenHash = hashToken(refreshToken);

  const session = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token');
  }

  if (session.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: session.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    logger.warn({ userId: session.userId }, 'Refresh token reuse detected — all sessions revoked');
    throw new AppError(401, 'TOKEN_REUSE_DETECTED', 'Session invalidated. Please sign in again.');
  }

  if (session.expiresAt < new Date()) {
    throw new AppError(401, 'REFRESH_TOKEN_EXPIRED', 'Refresh token expired');
  }

  if (session.user.deletedAt || session.user.status === 'INACTIVE') {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'Account is not active');
  }

  await prisma.refreshToken.update({
    where: { id: session.id },
    data: { revokedAt: new Date() },
  });

  const { roles, permissions } = await loadUserRolesAndPermissions(session.userId);
  return createSession(
    session.userId,
    roles,
    permissions,
    session.user,
    meta,
    false,
  );
}

export async function logout(sessionId: string, userId: string) {
  const session = await prisma.refreshToken.findFirst({
    where: { id: sessionId, userId, revokedAt: null },
  });

  if (session) {
    await prisma.refreshToken.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    await writeAuditLog({
      userId,
      action: 'LOGOUT',
      module: 'auth',
      entityType: 'User',
      entityId: userId,
    });
  }
}

export async function logoutAll(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function forgotPassword(email: string) {
  const user = await prisma.user.findFirst({
    where: { email: email.toLowerCase(), deletedAt: null },
  });

  if (!user) {
    return { message: 'If the email exists, an OTP has been sent.' };
  }

  const recentOtp = await prisma.emailOtp.findFirst({
    where: {
      userId: user.id,
      purpose: 'PASSWORD_RESET',
      usedAt: null,
      createdAt: { gte: new Date(Date.now() - env.OTP_RESEND_COOLDOWN_SECONDS * 1000) },
    },
  });

  if (recentOtp) {
    throw new AppError(429, 'OTP_COOLDOWN', 'Please wait before requesting another OTP');
  }

  const otp = generateOtpCode();
  await prisma.emailOtp.create({
    data: {
      userId: user.id,
      codeHash: hashOtp(otp),
      purpose: 'PASSWORD_RESET',
      expiresAt: addDuration(new Date(), `${env.OTP_EXPIRY_MINUTES}m`),
    },
  });

  await sendOtpEmail(user.email, otp, 'PASSWORD_RESET');
  return { message: 'If the email exists, an OTP has been sent.' };
}

export async function resetPassword(email: string, otp: string, newPassword: string) {
  const user = await prisma.user.findFirst({
    where: { email: email.toLowerCase(), deletedAt: null },
  });

  if (!user) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP');
  }

  const otpRecord = await prisma.emailOtp.findFirst({
    where: {
      userId: user.id,
      purpose: 'PASSWORD_RESET',
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!otpRecord || otpRecord.attempts >= env.OTP_MAX_ATTEMPTS) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP');
  }

  if (otpRecord.codeHash !== hashOtp(otp)) {
    await prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP');
  }

  const history = await prisma.passwordHistory.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 3,
    select: { passwordHash: true },
  });

  await assertPasswordNotInHistory(
    user.id,
    newPassword,
    history.map((h) => h.passwordHash),
  );

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        mustChangePassword: false,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    }),
    prisma.passwordHistory.create({
      data: { userId: user.id, passwordHash },
    }),
    prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await sendPasswordChangedEmail(user.email);
  return { message: 'Password reset successfully' };
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  const valid = await comparePassword(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Current password is incorrect');
  }

  const history = await prisma.passwordHistory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 3,
    select: { passwordHash: true },
  });

  await assertPasswordNotInHistory(
    userId,
    newPassword,
    [user.passwordHash, ...history.map((h) => h.passwordHash)],
  );

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: false },
    }),
    prisma.passwordHistory.create({
      data: { userId, passwordHash },
    }),
  ]);

  await sendPasswordChangedEmail(user.email);
  return { message: 'Password changed successfully' };
}

export async function verifyEmail(email: string, otp: string) {
  const user = await prisma.user.findFirst({
    where: { email: email.toLowerCase(), deletedAt: null },
  });

  if (!user) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP');
  }

  const otpRecord = await prisma.emailOtp.findFirst({
    where: {
      userId: user.id,
      purpose: 'EMAIL_VERIFICATION',
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!otpRecord || otpRecord.attempts >= env.OTP_MAX_ATTEMPTS) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP');
  }

  if (otpRecord.codeHash !== hashOtp(otp)) {
    await prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date(), status: 'ACTIVE' },
    }),
    prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return { message: 'Email verified successfully' };
}

export async function resendOtp(email: string, purpose: OtpPurpose) {
  const user = await prisma.user.findFirst({
    where: { email: email.toLowerCase(), deletedAt: null },
  });

  if (!user) {
    return { message: 'If the email exists, an OTP has been sent.' };
  }

  const recentOtp = await prisma.emailOtp.findFirst({
    where: {
      userId: user.id,
      purpose,
      usedAt: null,
      createdAt: { gte: new Date(Date.now() - env.OTP_RESEND_COOLDOWN_SECONDS * 1000) },
    },
  });

  if (recentOtp) {
    throw new AppError(429, 'OTP_COOLDOWN', 'Please wait before requesting another OTP');
  }

  const otp = generateOtpCode();
  await prisma.emailOtp.create({
    data: {
      userId: user.id,
      codeHash: hashOtp(otp),
      purpose,
      expiresAt: addDuration(new Date(), `${env.OTP_EXPIRY_MINUTES}m`),
    },
  });

  await sendOtpEmail(user.email, otp, purpose);
  return { message: 'If the email exists, an OTP has been sent.' };
}

export async function listSessions(userId: string) {
  const sessions = await prisma.refreshToken.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      userAgent: true,
      ipAddress: true,
      createdAt: true,
      expiresAt: true,
    },
  });

  return sessions;
}

export async function revokeSession(userId: string, sessionId: string) {
  const session = await prisma.refreshToken.findFirst({
    where: { id: sessionId, userId, revokedAt: null },
  });

  if (!session) {
    throw new AppError(404, 'NOT_FOUND', 'Session not found');
  }

  await prisma.refreshToken.update({
    where: { id: session.id },
    data: { revokedAt: new Date() },
  });
}

export async function getCurrentUser(userId: string): Promise<AuthUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  const { roles, permissions } = await loadUserRolesAndPermissions(userId);
  return toAuthUser(user, roles, permissions);
}
