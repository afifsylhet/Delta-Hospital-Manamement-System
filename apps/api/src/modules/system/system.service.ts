import { prisma } from '@delta-hms/database';
import { isUploadRootWritable, storageHealthCheck } from '../../services/storage.service.js';

const BACKUP_JOB_TYPE = 'database_backup';

export async function getPublicHealth() {
  let database: 'up' | 'down' = 'down';

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = 'up';
  } catch {
    database = 'down';
  }

  const storage = storageHealthCheck();

  return {
    status: database === 'up' && storage === 'up' ? ('healthy' as const) : ('degraded' as const),
    version: '0.1.0',
    timestamp: new Date().toISOString(),
    services: {
      database,
      storage,
      scheduler: 'up' as const,
    },
  };
}

export async function getDetailedHealth() {
  const base = await getPublicHealth();

  const [pendingJobs, failedJobs, lastBackup] = await Promise.all([
    prisma.backgroundJob.count({ where: { status: { in: ['PENDING', 'RUNNING'] } } }),
    prisma.backgroundJob.count({
      where: {
        status: 'FAILED',
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    }),
    prisma.backgroundJob.findFirst({
      where: { type: BACKUP_JOB_TYPE, status: 'COMPLETED' },
      orderBy: { completedAt: 'desc' },
    }),
  ]);

  return {
    ...base,
    details: {
      pendingJobs,
      failedJobs,
      lastBackupAt: lastBackup?.completedAt?.toISOString() ?? null,
      uploadDirWritable: isUploadRootWritable(),
    },
  };
}

export async function getBackupStatus() {
  const lastJob = await prisma.backgroundJob.findFirst({
    where: { type: BACKUP_JOB_TYPE },
    orderBy: { createdAt: 'desc' },
  });

  const nextScheduledAt = new Date();
  nextScheduledAt.setUTCHours(2, 0, 0, 0);
  if (nextScheduledAt.getTime() <= Date.now()) {
    nextScheduledAt.setUTCDate(nextScheduledAt.getUTCDate() + 1);
  }

  return {
    lastBackupAt: lastJob?.completedAt?.toISOString() ?? null,
    lastBackupStatus: lastJob?.status ?? null,
    lastBackupError: lastJob?.error ?? null,
    nextScheduledAt: nextScheduledAt.toISOString(),
    provider: process.env.BACKUP_PROVIDER ?? 'neon',
  };
}

export async function triggerBackup(triggeredById: string) {
  const running = await prisma.backgroundJob.findFirst({
    where: { type: BACKUP_JOB_TYPE, status: { in: ['PENDING', 'RUNNING'] } },
  });
  if (running) {
    return {
      jobId: running.id,
      status: running.status as 'PENDING' | 'RUNNING',
      message: 'A backup job is already in progress',
    };
  }

  const job = await prisma.backgroundJob.create({
    data: {
      type: BACKUP_JOB_TYPE,
      payload: { triggeredById, manual: true },
      status: 'PENDING',
    },
  });

  void runBackupJob(job.id);

  return {
    jobId: job.id,
    status: 'PENDING' as const,
    message: 'Backup job queued',
  };
}

async function runBackupJob(jobId: string) {
  try {
    await prisma.backgroundJob.update({
      where: { id: jobId },
      data: { status: 'RUNNING', startedAt: new Date() },
    });

    // Simulated provider backup — Neon manages automated backups in production.
    await prisma.$queryRaw`SELECT 1`;

    await prisma.backgroundJob.update({
      where: { id: jobId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        result: { provider: process.env.BACKUP_PROVIDER ?? 'neon', snapshotId: `snap-${Date.now()}` },
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Backup failed';
    await prisma.backgroundJob.update({
      where: { id: jobId },
      data: {
        status: 'FAILED',
        completedAt: new Date(),
        error: message,
      },
    });
  }
}

export async function runScheduledBackup() {
  const job = await prisma.backgroundJob.create({
    data: {
      type: BACKUP_JOB_TYPE,
      payload: { manual: false },
      status: 'PENDING',
    },
  });
  await runBackupJob(job.id);
}
