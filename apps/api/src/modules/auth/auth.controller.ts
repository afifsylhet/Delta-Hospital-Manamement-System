import type { Request, Response, NextFunction } from 'express';
import { env } from '../../config/env.js';
import { getClientMeta } from '../../utils/request.js';
import { addDuration } from '../../utils/duration.js';
import * as authService from './auth.service.js';

function setRefreshCookie(res: Response, token: string, rememberMe: boolean) {
  const maxAge = rememberMe
    ? addDuration(new Date(), '30d').getTime() - Date.now()
    : addDuration(new Date(), env.JWT_REFRESH_EXPIRES_IN).getTime() - Date.now();

  res.cookie(env.REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
    maxAge,
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(env.REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
  });
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password, rememberMe } = req.body as {
      email: string;
      password: string;
      rememberMe?: boolean;
    };
    const result = await authService.login(email, password, rememberMe ?? false, getClientMeta(req));
    setRefreshCookie(res, result.refreshToken, rememberMe ?? false);
    res.json({
      success: true,
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const refreshToken = req.cookies?.[env.REFRESH_COOKIE_NAME] as string | undefined;
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Refresh token required' },
      });
    }

    const result = await authService.refresh(refreshToken, getClientMeta(req));
    setRefreshCookie(res, result.refreshToken, false);
    res.json({
      success: true,
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    if (req.user?.sid && req.user.sub) {
      await authService.logout(req.user.sid, req.user.sub);
    }
    clearRefreshCookie(res);
    res.json({ success: true, data: { message: 'Logged out' } });
  } catch (error) {
    next(error);
  }
}

export async function logoutAll(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user?.sub) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
    }
    await authService.logoutAll(req.user.sub);
    clearRefreshCookie(res);
    res.json({ success: true, data: { message: 'Logged out from all devices' } });
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = req.body as { email: string };
    const result = await authService.forgotPassword(email);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, otp, newPassword } = req.body as {
      email: string;
      otp: string;
      newPassword: string;
    };
    const result = await authService.resetPassword(email, otp, newPassword);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    const result = await authService.changePassword(req.user!.sub, currentPassword, newPassword);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function verifyEmail(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, otp } = req.body as { email: string; otp: string };
    const result = await authService.verifyEmail(email, otp);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function resendOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, purpose } = req.body as { email: string; purpose: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' | 'TWO_FACTOR' };
    const result = await authService.resendOtp(email, purpose);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function listSessions(req: Request, res: Response, next: NextFunction) {
  try {
    const sessions = await authService.listSessions(req.user!.sub);
    res.json({ success: true, data: sessions });
  } catch (error) {
    next(error);
  }
}

export async function revokeSession(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.revokeSession(req.user!.sub, String(req.params.id));
    res.json({ success: true, data: { message: 'Session revoked' } });
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.getCurrentUser(req.user!.sub);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}
