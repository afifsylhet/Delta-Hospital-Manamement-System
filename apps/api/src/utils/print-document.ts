import { prisma } from '@delta-hms/database';
import type { PrintDocumentType } from '@delta-hms/shared';
import { buildQrChecksum } from '../services/storage.service.js';

export async function getHospitalPrintContext() {
  const settings = await prisma.hospitalSettings.findUnique({ where: { id: 'singleton' } });

  return {
    hospital: settings
      ? {
          name: settings.name,
          address: settings.address,
          phone: settings.phone,
          email: settings.email,
          logoUrl: settings.logoUrl,
        }
      : null,
    developerFooter: {
      website: settings?.developerFooterWebsite ?? null,
      email: settings?.developerFooterEmail ?? null,
      locked: settings?.developerFooterLocked ?? false,
    },
  };
}

export async function wrapPrintDocument(
  documentType: PrintDocumentType,
  document: unknown,
  qrFields?: Record<string, unknown>,
) {
  const { hospital, developerFooter } = await getHospitalPrintContext();
  const qrPayload = qrFields
    ? { type: documentType, ...qrFields, checksum: buildQrChecksum({ type: documentType, ...qrFields }) }
    : undefined;

  return {
    documentType,
    generatedAt: new Date().toISOString(),
    hospital,
    developerFooter,
    qrPayload,
    document,
  };
}
