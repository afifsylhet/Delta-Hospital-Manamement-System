import { prisma } from '@delta-hms/database';
import type { Request, Response } from 'express';

export async function getHealth(_req: Request, res: Response) {
  let database: 'up' | 'down' = 'down';

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = 'up';
  } catch {
    database = 'down';
  }

  res.json({
    success: true,
    data: {
      status: database === 'up' ? 'healthy' : 'degraded',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      services: {
        database,
        storage: 'up',
        scheduler: 'up',
      },
    },
  });
}
