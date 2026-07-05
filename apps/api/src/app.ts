import 'dotenv/config';
import path from 'node:path';
import { prisma } from '@delta-hms/database';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { apiRateLimiter } from './middleware/rate-limiter.js';
import { registerRoutes } from './routes/index.js';
import { startScheduler } from './jobs/scheduler.js';
import { logger } from './utils/logger.js';

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use((req, _res, next) => {
  logger.info({ method: req.method, path: req.path }, 'request');
  next();
});
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(path.resolve('uploads')));
app.use('/api/v1', apiRateLimiter);

registerRoutes(app);

app.use(errorHandler);

async function main() {
  try {
    await prisma.$connect();
    startScheduler();
    app.listen(env.PORT, () => {
      logger.info({ port: env.PORT }, 'DELTA HMS API started');
    });
  } catch (error) {
    logger.error({ error }, 'Failed to start API');
    process.exit(1);
  }
}

main();

export { app };
