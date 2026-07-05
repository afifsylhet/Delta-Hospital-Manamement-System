import type { ImportCommitInput, ImportEntity, ImportPreviewInput } from '@delta-hms/shared';
import { apiRequest } from './api';

export interface ImportPreviewResult {
  entity: string;
  totalRows: number;
  validCount: number;
  errorCount: number;
  rows: { row: number; valid: boolean; data?: Record<string, unknown>; error?: string }[];
}

export interface ImportCommitResult {
  entity: string;
  created: number;
  failed: number;
  errors: { row: number; error: string }[];
}

export function previewImport(token: string, entity: ImportEntity, data: ImportPreviewInput) {
  return apiRequest<ImportPreviewResult>(`/import/${entity}/preview`, {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function commitImport(token: string, entity: ImportEntity, data: ImportCommitInput) {
  return apiRequest<ImportCommitResult>(`/import/${entity}/commit`, {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}
