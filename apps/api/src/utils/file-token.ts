import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../middleware/error-handler.js';

const FILE_DOWNLOAD_EXPIRES_SECONDS = 15 * 60;

export function signFileDownload(fileId: string) {
  const expiresAt = new Date(Date.now() + FILE_DOWNLOAD_EXPIRES_SECONDS * 1000);
  const token = jwt.sign(
    { sub: fileId, type: 'file-download' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: FILE_DOWNLOAD_EXPIRES_SECONDS },
  );

  return {
    token,
    expiresAt: expiresAt.toISOString(),
    downloadUrl: `/api/v1/files/${fileId}/download?token=${token}`,
  };
}

export function verifyFileDownloadToken(token: string) {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string; type: string };
    if (payload.type !== 'file-download') {
      throw new AppError(401, 'INVALID_TOKEN', 'Invalid download token');
    }
    return payload.sub;
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Invalid or expired download token');
  }
}
