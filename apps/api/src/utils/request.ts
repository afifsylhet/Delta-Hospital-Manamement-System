import type { Request } from 'express';

export function getClientMeta(req: Request) {
  return {
    ipAddress: req.ip ?? req.socket.remoteAddress ?? undefined,
    userAgent: req.get('user-agent') ?? undefined,
  };
}
