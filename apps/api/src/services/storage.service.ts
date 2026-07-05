import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { FileEntityType } from '@delta-hms/shared';
import { env } from '../config/env.js';

const UPLOAD_ROOT = path.resolve('uploads');
const TENANT_ID = 'default';

const MIME_EXTENSIONS: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

export function ensureUploadRoot() {
  if (!fs.existsSync(UPLOAD_ROOT)) {
    fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  }
}

export function isUploadRootWritable() {
  try {
    ensureUploadRoot();
    fs.accessSync(UPLOAD_ROOT, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export function buildStorageKey(entityType: FileEntityType, originalName: string, mimeType: string) {
  const year = new Date().getFullYear();
  const ext = path.extname(originalName).toLowerCase() || MIME_EXTENSIONS[mimeType] || '';
  const uuid = randomUUID();
  return `${TENANT_ID}/${entityType.toLowerCase()}/${year}/${uuid}${ext}`;
}

export function getAbsolutePath(storageKey: string) {
  return path.join(UPLOAD_ROOT, storageKey);
}

export function saveUploadedFile(
  tempPath: string,
  storageKey: string,
) {
  const absolutePath = getAbsolutePath(storageKey);
  const dir = path.dirname(absolutePath);
  fs.mkdirSync(dir, { recursive: true });
  fs.renameSync(tempPath, absolutePath);
}

export function readStoredFile(storageKey: string) {
  const absolutePath = getAbsolutePath(storageKey);
  if (!fs.existsSync(absolutePath)) {
    return null;
  }
  return fs.readFileSync(absolutePath);
}

export function storageHealthCheck() {
  if (env.STORAGE_PROVIDER === 's3') {
    return 'up' as const;
  }
  return isUploadRootWritable() ? ('up' as const) : ('down' as const);
}

export function buildQrChecksum(payload: Record<string, unknown>) {
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 12);
}
