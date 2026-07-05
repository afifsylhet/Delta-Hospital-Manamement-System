import { prisma, type Prisma } from '@delta-hms/database';
import type { CreatePrescriptionInput, DispensePrescriptionInput, PrescriptionListQuery } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';
import { deductStockFEFO } from '../pharmacy/pharmacy.service.js';

const rxInclude = {
  patient: { select: { id: true, patientNumber: true, name: true } },
  doctor: { select: { id: true, name: true } },
  encounter: { select: { id: true, type: true } },
  items: true,
} satisfies Prisma.PrescriptionInclude;

function formatPrescription(rx: {
  id: string;
  prescriptionNumber: string;
  encounterId: string;
  patientId: string;
  doctorId: string;
  status: string;
  notes: string | null;
  createdAt: Date;
  patient?: { id: string; patientNumber: string; name: string };
  doctor?: { id: string; name: string };
  encounter?: { id: string; type: string };
  items?: {
    id: string;
    medicineId: string | null;
    medicineName: string;
    dosage: string | null;
    frequency: string | null;
    duration: string | null;
    instructions: string | null;
    quantity: number;
    dispensedQty: number;
  }[];
}) {
  return {
    id: rx.id,
    prescriptionNumber: rx.prescriptionNumber,
    encounterId: rx.encounterId,
    patientId: rx.patientId,
    doctorId: rx.doctorId,
    status: rx.status,
    notes: rx.notes,
    patient: rx.patient,
    doctor: rx.doctor,
    encounter: rx.encounter,
    items: rx.items,
    createdAt: rx.createdAt.toISOString(),
  };
}

export async function listPrescriptions(query: PrescriptionListQuery) {
  const { page, limit, patientId, encounterId, status } = query;
  const skip = (page - 1) * limit;
  const where: Prisma.PrescriptionWhereInput = {
    ...(patientId ? { patientId } : {}),
    ...(encounterId ? { encounterId } : {}),
    ...(status ? { status } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.prescription.findMany({ where, include: rxInclude, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.prescription.count({ where }),
  ]);
  return { items: items.map(formatPrescription), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getPrescriptionById(id: string) {
  const rx = await prisma.prescription.findUnique({ where: { id }, include: rxInclude });
  if (!rx) throw new AppError(404, 'NOT_FOUND', 'Prescription not found');
  return formatPrescription(rx);
}

export async function createPrescription(input: CreatePrescriptionInput) {
  const encounter = await prisma.encounter.findUnique({
    where: { id: input.encounterId },
    include: { patient: true, doctor: true },
  });
  if (!encounter) throw new AppError(404, 'NOT_FOUND', 'Encounter not found');

  const prescriptionNumber = await nextDocumentNumber('PRESCRIPTION');
  const rx = await prisma.prescription.create({
    data: {
      prescriptionNumber,
      encounterId: encounter.id,
      patientId: encounter.patientId,
      doctorId: encounter.doctorId,
      notes: input.notes,
      items: {
        create: input.items.map((item) => ({
          medicineId: item.medicineId,
          medicineName: item.medicineName,
          dosage: item.dosage,
          frequency: item.frequency,
          duration: item.duration,
          instructions: item.instructions,
          quantity: item.quantity ?? 1,
        })),
      },
    },
    include: rxInclude,
  });

  return formatPrescription(rx);
}

export async function dispensePrescription(id: string, input: DispensePrescriptionInput, userId: string) {
  const rx = await prisma.prescription.findUnique({ where: { id }, include: { items: true } });
  if (!rx) throw new AppError(404, 'NOT_FOUND', 'Prescription not found');
  if (rx.status === 'CANCELLED' || rx.status === 'DISPENSED') {
    throw new AppError(400, 'INVALID_STATUS', 'Prescription cannot be dispensed');
  }

  for (const disp of input.items) {
    const item = rx.items.find((i) => i.id === disp.itemId);
    if (!item) throw new AppError(400, 'INVALID_ITEM', 'Prescription item not found');
    const remaining = item.quantity - item.dispensedQty;
    if (disp.quantity > remaining) throw new AppError(400, 'OVER_DISPENSE', `Cannot dispense more than ${remaining}`);

    if (item.medicineId) {
      await deductStockFEFO(item.medicineId, disp.quantity, userId, 'PRESCRIPTION', rx.id);
    }

    await prisma.prescriptionItem.update({
      where: { id: item.id },
      data: { dispensedQty: { increment: disp.quantity } },
    });
  }

  const updated = await prisma.prescription.findUnique({ where: { id }, include: { items: true } });
  const allDispensed = updated!.items.every((i) => i.dispensedQty >= i.quantity);
  const status = allDispensed ? 'DISPENSED' : 'ACTIVE';

  const result = await prisma.prescription.update({
    where: { id },
    data: { status },
    include: rxInclude,
  });

  return formatPrescription(result);
}
