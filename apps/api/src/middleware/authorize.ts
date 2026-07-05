import type { NextFunction, Request, Response } from 'express';
import { AppError } from './error-handler.js';

export function authorize(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    }

    if (req.user.roles.includes('ADMIN')) {
      return next();
    }

    const hasPermission = requiredPermissions.some((p) => req.user!.permissions.includes(p));
    if (!hasPermission) {
      return next(new AppError(403, 'FORBIDDEN', 'Insufficient permissions'));
    }

    next();
  };
}
