import { prisma } from '@delta-hms/database';
import type { FileEntityType } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import {
  buildStorageKey,
  getAbsolutePath,
  saveUploadedFile,
} from '../../services/storage.service.js';
import { signFileDownload } from '../../utils/file-token.js';

const ENTITY_PERMISSIONS: Record<FileEntityType, string | null> = {
  PATIENT: 'patient.update',
  LAB_ORDER: 'lab.update',
  EXPENSE: 'expense.create',
  INSURANCE_CLAIM: 'insurance.update',
  GENERAL: 'file.upload',
};

function formatFile(record: {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  entityType: FileEntityType;
  entityId: string | null;
  uploadedById: string;
  createdAt: Date;
}) {
  const signed = signFileDownload(record.id);
  return {
    id: record.id,
    originalName: record.originalName,
    mimeType: record.mimeType,
    size: record.size,
    entityType: record.entityType,
    entityId: record.entityId,
    uploadedById: record.uploadedById,
    createdAt: record.createdAt.toISOString(),
    downloadUrl: signed.downloadUrl,
    expiresAt: signed.expiresAt,
  };
}

export function getRequiredUploadPermission(entityType: FileEntityType) {
  return ENTITY_PERMISSIONS[entityType] ?? 'file.upload';
}

export async function uploadFile(
  file: { path: string; originalname: string; mimetype: string; size: number },
  uploadedById: string,
  entityType: FileEntityType,
  entityId?: string,
) {
  const storageKey = buildStorageKey(entityType, file.originalname, file.mimetype);
  saveUploadedFile(file.path, storageKey);

  const record = await prisma.file.create({
    data: {
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      storageKey,
      entityType,
      entityId,
      uploadedById,
    },
  });

  return formatFile(record);
}

export async function getFileById(id: string) {
  const record = await prisma.file.findFirst({
    where: { id, deletedAt: null },
  });
  if (!record) {
    throw new AppError(404, 'NOT_FOUND', 'File not found');
  }
  return formatFile(record);
}

export async function getFileForDownload(id: string) {
  const record = await prisma.file.findFirst({
    where: { id, deletedAt: null },
  });
  if (!record) {
    throw new AppError(404, 'NOT_FOUND', 'File not found');
  }

  const absolutePath = getAbsolutePath(record.storageKey);
  return { record, absolutePath };
}

export async function softDeleteFile(id: string) {
  const record = await prisma.file.findFirst({ where: { id, deletedAt: null } });
  if (!record) {
    throw new AppError(404, 'NOT_FOUND', 'File not found');
  }

  await prisma.file.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return { id, deletedAt: new Date().toISOString() };
}

export async function listFiles(query: { entityType?: FileEntityType; entityId?: string; page: number; limit: number }) {
  const { page, limit, entityType, entityId } = query;
  const skip = (page - 1) * limit;
  const where = {
    deletedAt: null,
    ...(entityType ? { entityType } : {}),
    ...(entityId ? { entityId } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.file.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.file.count({ where }),
  ]);

  return {
    items: items.map(formatFile),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
