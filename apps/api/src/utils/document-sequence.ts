import { prisma, type DocumentType } from '@delta-hms/database';

const DEFAULT_PREFIXES: Record<DocumentType, string> = {
  PATIENT: 'PAT',
  INVOICE: 'INV',
  VOUCHER: 'DV',
  LAB_ORDER: 'LAB',
  ADMISSION: 'ADM',
  PRESCRIPTION: 'RX',
  PAYMENT: 'RCP',
};

export async function nextDocumentNumber(type: DocumentType, prefix?: string) {
  const year = new Date().getFullYear();
  const docPrefix = prefix ?? DEFAULT_PREFIXES[type];

  return prisma.$transaction(async (tx) => {
    const existing = await tx.documentSequence.findUnique({
      where: { type_year: { type, year } },
    });

    const nextNumber = (existing?.lastNumber ?? 0) + 1;

    await tx.documentSequence.upsert({
      where: { type_year: { type, year } },
      create: { type, prefix: docPrefix, year, lastNumber: nextNumber },
      update: { lastNumber: nextNumber },
    });

    return `${docPrefix}-${year}-${String(nextNumber).padStart(4, '0')}`;
  });
}
