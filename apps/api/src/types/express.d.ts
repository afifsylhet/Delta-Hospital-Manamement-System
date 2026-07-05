import type { AccessTokenPayload } from '../utils/jwt.js';

export interface AuthUser extends AccessTokenPayload {}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
