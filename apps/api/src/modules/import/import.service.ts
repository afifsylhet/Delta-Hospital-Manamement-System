import { prisma } from '@delta-hms/database';
import type { ImportEntity } from '@delta-hms/shared';
import { createCategorySchema, createLabTestSchema, createMedicineSchema } from '@delta-hms/shared';
import { z } from 'zod';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';
import { writeAuditLog } from '../../utils/audit-log.js';

const ENTITY_PERMISSION: Record<ImportEntity, string> = {
  patients: 'patient.create',
  medicines: 'pharmacy.create',
  'lab-tests': 'lab.create',
  categories: 'category.create',
};

const patientImportRowSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(1),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  age: z.coerce.number().int().min(0).max(150).optional(),
  type: z.enum(['OUTPATIENT', 'INPATIENT']).optional().default('OUTPATIENT'),
});

function parseCsv(csv: string): Record<string, string>[] {
  const lines = csv.trim().split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0]!.split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line, index) => {
    const values = line.match(/("([^"]|"")*"|[^,]*)/g)?.map((v) => v.trim().replace(/^"|"$/g, '').replace(/""/g, '"')) ?? [];
    const row: Record<string, string> = { _row: String(index + 2) };
    headers.forEach((h, i) => { row[h] = values[i] ?? ''; });
    return row;
  });
}

function validateRow(entity: ImportEntity, row: Record<string, unknown>) {
  try {
    switch (entity) {
      case 'patients':
        return { valid: true, data: patientImportRowSchema.parse(row) };
      case 'medicines':
        return { valid: true, data: createMedicineSchema.parse(row) };
      case 'lab-tests':
        return { valid: true, data: createLabTestSchema.parse({ ...row, parameters: [] }) };
      case 'categories':
        return { valid: true, data: createCategorySchema.parse(row) };
      default:
        return { valid: false, error: 'Unknown entity' };
    }
  } catch (err) {
    const message = err instanceof z.ZodError ? err.errors.map((e) => e.message).join('; ') : 'Invalid row';
    return { valid: false, error: message };
  }
}

export function assertImportPermission(entity: string, permissions: string[]) {
  if (!(entity in ENTITY_PERMISSION)) throw new AppError(400, 'INVALID_ENTITY', 'Unsupported import entity');
  const required = ENTITY_PERMISSION[entity as ImportEntity];
  if (!permissions.includes(required)) throw new AppError(403, 'FORBIDDEN', `Requires ${required}`);
}

export async function previewImport(entity: ImportEntity, csv: string) {
  const rows = parseCsv(csv);
  const results = rows.map((row) => {
    const result = validateRow(entity, row);
    return {
      row: Number(row._row),
      valid: result.valid,
      data: result.valid ? result.data : undefined,
      error: result.valid ? undefined : result.error,
    };
  });
  return {
    entity,
    totalRows: rows.length,
    validCount: results.filter((r) => r.valid).length,
    errorCount: results.filter((r) => !r.valid).length,
    rows: results,
  };
}

export async function commitImport(entity: ImportEntity, rows: Record<string, unknown>[], userId: string) {
  let created = 0;
  const errors: { row: number; error: string }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const validation = validateRow(entity, row);
    if (!validation.valid || !validation.data) {
      errors.push({ row: i + 1, error: validation.error ?? 'Invalid' });
      continue;
    }

    try {
      switch (entity) {
        case 'patients': {
          const data = validation.data as z.infer<typeof patientImportRowSchema>;
          const patientNumber = await nextDocumentNumber('PATIENT');
          await prisma.patient.create({
            data: {
              patientNumber,
              name: data.name,
              phone: data.phone,
              gender: data.gender,
              age: data.age,
              type: data.type,
            },
          });
          break;
        }
        case 'medicines': {
          const data = validation.data as z.infer<typeof createMedicineSchema>;
          await prisma.medicine.create({ data });
          break;
        }
        case 'lab-tests': {
          const data = validation.data as z.infer<typeof createLabTestSchema>;
          await prisma.labTest.create({
            data: { code: data.code.toUpperCase(), name: data.name, category: data.category, price: data.price ?? 0 },
          });
          break;
        }
        case 'categories': {
          const data = validation.data as z.infer<typeof createCategorySchema>;
          await prisma.billingCategory.create({ data });
          break;
        }
      }
      created++;
    } catch (err) {
      errors.push({ row: i + 1, error: err instanceof Error ? err.message : 'Failed to create' });
    }
  }

  await writeAuditLog({
    userId,
    action: 'CREATE',
    module: 'import',
    entityType: entity,
    newValues: { created, errors: errors.length },
  });

  return { entity, created, failed: errors.length, errors };
}
