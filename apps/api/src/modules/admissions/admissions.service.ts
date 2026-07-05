import { prisma, type Prisma } from '@delta-hms/database';
import type {
  AdmissionListQuery,
  BedAvailabilityQuery,
  CreateAdmissionInput,
  DischargeAdmissionInput,
  TransferAdmissionInput,
} from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';

function daysBetween(start: Date, end: Date) {
  return Math.max(0, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}

const admissionInclude = {
  patient: { select: { id: true, patientNumber: true, name: true, type: true } },
  doctor: { select: { id: true, name: true } },
  bed: {
    select: {
      id: true,
      bedNumber: true,
      type: true,
      status: true,
      dailyRate: true,
      ward: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.AdmissionInclude;

function formatAdmission(a: {
  id: string;
  admissionNumber: string;
  patientId: string;
  bedId: string;
  doctorId: string;
  status: string;
  admittedAt: Date;
  dischargedAt: Date | null;
  dischargeNotes: string | null;
  notes: string | null;
  createdAt: Date;
  patient?: { id: string; patientNumber: string; name: string; type: string };
  doctor?: { id: string; name: string };
  bed?: {
    id: string;
    bedNumber: string;
    type: string | null;
    status: string;
    dailyRate: Prisma.Decimal;
    ward: { id: string; name: string };
  };
}) {
  const end = a.dischargedAt ?? new Date();
  return {
    id: a.id,
    admissionNumber: a.admissionNumber,
    patientId: a.patientId,
    bedId: a.bedId,
    doctorId: a.doctorId,
    status: a.status,
    admittedAt: a.admittedAt.toISOString(),
    dischargedAt: a.dischargedAt?.toISOString() ?? null,
    dischargeNotes: a.dischargeNotes,
    notes: a.notes,
    lengthOfStayDays: daysBetween(a.admittedAt, end),
    patient: a.patient,
    doctor: a.doctor,
    bed: a.bed
      ? {
          ...a.bed,
          dailyRate: Number(a.bed.dailyRate),
          ward: a.bed.ward,
        }
      : undefined,
    createdAt: a.createdAt.toISOString(),
  };
}

export async function listWards() {
  const wards = await prisma.ward.findMany({
    where: { deletedAt: null, isActive: true },
    include: {
      department: { select: { id: true, name: true, code: true } },
      beds: { select: { id: true, status: true } },
    },
    orderBy: { name: 'asc' },
  });
  return wards.map((w) => ({
    id: w.id,
    name: w.name,
    department: w.department,
    bedCount: w.beds.length,
    occupiedCount: w.beds.filter((b) => b.status === 'OCCUPIED').length,
    availableCount: w.beds.filter((b) => b.status === 'AVAILABLE').length,
  }));
}

export async function listBeds() {
  const beds = await prisma.bed.findMany({
    include: { ward: { select: { id: true, name: true } } },
    orderBy: [{ ward: { name: 'asc' } }, { bedNumber: 'asc' }],
  });
  return beds.map((b) => ({
    id: b.id,
    bedNumber: b.bedNumber,
    type: b.type,
    status: b.status,
    dailyRate: Number(b.dailyRate),
    ward: b.ward,
  }));
}

export async function getBedAvailability(query: BedAvailabilityQuery) {
  const beds = await prisma.bed.findMany({
    where: {
      status: 'AVAILABLE',
      ...(query.wardId ? { wardId: query.wardId } : {}),
      ...(query.type ? { type: query.type } : {}),
    },
    include: { ward: { select: { id: true, name: true } } },
    orderBy: [{ ward: { name: 'asc' } }, { bedNumber: 'asc' }],
  });
  return beds.map((b) => ({
    id: b.id,
    bedNumber: b.bedNumber,
    type: b.type,
    dailyRate: Number(b.dailyRate),
    ward: b.ward,
  }));
}

export async function listAdmissions(query: AdmissionListQuery) {
  const { page, limit, patientId, status, wardId } = query;
  const skip = (page - 1) * limit;
  const where: Prisma.AdmissionWhereInput = {
    ...(patientId ? { patientId } : {}),
    ...(status ? { status } : {}),
    ...(wardId ? { bed: { wardId } } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.admission.findMany({
      where,
      include: admissionInclude,
      orderBy: { admittedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.admission.count({ where }),
  ]);
  return {
    items: items.map(formatAdmission),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getAdmissionById(id: string) {
  const admission = await prisma.admission.findUnique({ where: { id }, include: admissionInclude });
  if (!admission) throw new AppError(404, 'NOT_FOUND', 'Admission not found');
  return formatAdmission(admission);
}

export async function createAdmission(input: CreateAdmissionInput) {
  const [patient, bed, doctor] = await Promise.all([
    prisma.patient.findFirst({ where: { id: input.patientId, deletedAt: null } }),
    prisma.bed.findUnique({ where: { id: input.bedId }, include: { ward: true } }),
    prisma.doctor.findFirst({ where: { id: input.doctorId, deletedAt: null, isActive: true } }),
  ]);

  if (!patient) throw new AppError(400, 'INVALID_PATIENT', 'Patient not found');
  if (!bed) throw new AppError(400, 'INVALID_BED', 'Bed not found');
  if (bed.status !== 'AVAILABLE') throw new AppError(400, 'BED_NOT_AVAILABLE', 'Bed is not available');
  if (!doctor) throw new AppError(400, 'INVALID_DOCTOR', 'Doctor not found');

  const activeAdmission = await prisma.admission.findFirst({
    where: { patientId: input.patientId, status: 'ADMITTED' },
  });
  if (activeAdmission) throw new AppError(400, 'ALREADY_ADMITTED', 'Patient already has an active admission');

  const admissionNumber = await nextDocumentNumber('ADMISSION');

  const admission = await prisma.$transaction(async (tx) => {
    await tx.bed.update({ where: { id: input.bedId }, data: { status: 'OCCUPIED' } });
    await tx.patient.update({ where: { id: input.patientId }, data: { type: 'INPATIENT' } });
    return tx.admission.create({
      data: {
        admissionNumber,
        patientId: input.patientId,
        bedId: input.bedId,
        doctorId: input.doctorId,
        notes: input.notes,
        admittedAt: input.admittedAt ? new Date(input.admittedAt) : undefined,
      },
      include: admissionInclude,
    });
  });

  return formatAdmission(admission);
}

export async function transferAdmission(id: string, input: TransferAdmissionInput) {
  const admission = await prisma.admission.findUnique({ where: { id } });
  if (!admission) throw new AppError(404, 'NOT_FOUND', 'Admission not found');
  if (admission.status !== 'ADMITTED') throw new AppError(400, 'INVALID_STATUS', 'Only active admissions can be transferred');
  if (admission.bedId === input.bedId) throw new AppError(400, 'SAME_BED', 'Patient is already on this bed');

  const newBed = await prisma.bed.findUnique({ where: { id: input.bedId } });
  if (!newBed) throw new AppError(400, 'INVALID_BED', 'Target bed not found');
  if (newBed.status !== 'AVAILABLE') throw new AppError(400, 'BED_NOT_AVAILABLE', 'Target bed is not available');

  const updated = await prisma.$transaction(async (tx) => {
    await tx.bed.update({ where: { id: admission.bedId }, data: { status: 'AVAILABLE' } });
    await tx.bed.update({ where: { id: input.bedId }, data: { status: 'OCCUPIED' } });
    return tx.admission.update({
      where: { id },
      data: {
        bedId: input.bedId,
        notes: input.notes ?? admission.notes,
        status: 'ADMITTED',
      },
      include: admissionInclude,
    });
  });

  return formatAdmission(updated);
}

export async function dischargeAdmission(id: string, input: DischargeAdmissionInput) {
  const admission = await prisma.admission.findUnique({ where: { id } });
  if (!admission) throw new AppError(404, 'NOT_FOUND', 'Admission not found');
  if (admission.status === 'DISCHARGED') throw new AppError(400, 'ALREADY_DISCHARGED', 'Admission already discharged');

  const dischargedAt = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    await tx.bed.update({ where: { id: admission.bedId }, data: { status: 'AVAILABLE' } });
    const result = await tx.admission.update({
      where: { id },
      data: {
        status: 'DISCHARGED',
        dischargedAt,
        dischargeNotes: input.dischargeNotes,
      },
      include: admissionInclude,
    });

    const otherActive = await tx.admission.count({
      where: { patientId: admission.patientId, status: 'ADMITTED', id: { not: id } },
    });
    if (otherActive === 0) {
      await tx.patient.update({ where: { id: admission.patientId }, data: { type: 'OUTPATIENT' } });
    }

    return result;
  });

  return formatAdmission(updated);
}

export async function getOccupancySummary() {
  const [total, occupied, available, maintenance, reserved] = await Promise.all([
    prisma.bed.count(),
    prisma.bed.count({ where: { status: 'OCCUPIED' } }),
    prisma.bed.count({ where: { status: 'AVAILABLE' } }),
    prisma.bed.count({ where: { status: 'MAINTENANCE' } }),
    prisma.bed.count({ where: { status: 'RESERVED' } }),
  ]);
  const activeAdmissions = await prisma.admission.count({ where: { status: 'ADMITTED' } });
  return {
    totalBeds: total,
    occupied,
    available,
    maintenance,
    reserved,
    occupancyRate: total > 0 ? Math.round((occupied / total) * 100) : 0,
    activeAdmissions,
  };
}
