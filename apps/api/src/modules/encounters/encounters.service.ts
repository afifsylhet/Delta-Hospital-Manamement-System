import { prisma, type EncounterStatus, type Prisma } from '@delta-hms/database';
import type {
  CreateClinicalNoteInput,
  CreateDiagnosisInput,
  CreateEncounterInput,
  EncounterListQuery,
  UpdateEncounterInput,
  VitalSignInput,
} from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { logger } from '../../utils/logger.js';

const encounterInclude = {
  patient: { select: { id: true, patientNumber: true, name: true } },
  doctor: { select: { id: true, name: true } },
  department: { select: { id: true, name: true, code: true } },
} satisfies Prisma.EncounterInclude;

function formatEncounter(encounter: {
  id: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  type: string;
  status: EncounterStatus;
  chiefComplaint: string | null;
  signedAt: Date | null;
  signedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  patient?: { id: string; patientNumber: string; name: string };
  doctor?: { id: string; name: string };
  department?: { id: string; name: string; code: string };
}) {
  return {
    id: encounter.id,
    patientId: encounter.patientId,
    doctorId: encounter.doctorId,
    departmentId: encounter.departmentId,
    type: encounter.type,
    status: encounter.status,
    chiefComplaint: encounter.chiefComplaint,
    signedAt: encounter.signedAt?.toISOString() ?? null,
    signedById: encounter.signedById,
    patient: encounter.patient,
    doctor: encounter.doctor,
    department: encounter.department,
    createdAt: encounter.createdAt.toISOString(),
    updatedAt: encounter.updatedAt.toISOString(),
  };
}

async function assertRefs(patientId: string, doctorId: string, departmentId: string) {
  const [patient, doctor, department] = await Promise.all([
    prisma.patient.findFirst({ where: { id: patientId, deletedAt: null, status: 'ACTIVE' } }),
    prisma.doctor.findFirst({ where: { id: doctorId, deletedAt: null, isActive: true } }),
    prisma.department.findFirst({ where: { id: departmentId, deletedAt: null, isActive: true } }),
  ]);
  if (!patient) throw new AppError(400, 'INVALID_PATIENT', 'Patient not found or inactive');
  if (!doctor) throw new AppError(400, 'INVALID_DOCTOR', 'Doctor not found or inactive');
  if (!department) throw new AppError(400, 'INVALID_DEPARTMENT', 'Department not found or inactive');
}

export async function listEncounters(query: EncounterListQuery) {
  const { page, limit, q, patientId, doctorId, status } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.EncounterWhereInput = {
    ...(patientId ? { patientId } : {}),
    ...(doctorId ? { doctorId } : {}),
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { chiefComplaint: { contains: q, mode: 'insensitive' } },
            { patient: { name: { contains: q, mode: 'insensitive' } } },
            { patient: { patientNumber: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.encounter.findMany({
      where,
      include: encounterInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.encounter.count({ where }),
  ]);

  return {
    items: items.map(formatEncounter),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getEncounterById(id: string) {
  const encounter = await prisma.encounter.findUnique({
    where: { id },
    include: {
      ...encounterInclude,
      vitals: { orderBy: { recordedAt: 'desc' } },
      notes: {
        include: { author: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      diagnoses: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!encounter) throw new AppError(404, 'NOT_FOUND', 'Encounter not found');

  return {
    ...formatEncounter(encounter),
    vitals: encounter.vitals.map((v) => ({
      id: v.id,
      bpSystolic: v.bpSystolic,
      bpDiastolic: v.bpDiastolic,
      pulse: v.pulse,
      temperature: v.temperature ? Number(v.temperature) : null,
      weight: v.weight ? Number(v.weight) : null,
      height: v.height ? Number(v.height) : null,
      spO2: v.spO2,
      recordedAt: v.recordedAt.toISOString(),
    })),
    notes: encounter.notes.map((n) => ({
      id: n.id,
      type: n.type,
      content: n.content,
      isPrivate: n.isPrivate,
      author: n.author,
      createdAt: n.createdAt.toISOString(),
    })),
    diagnoses: encounter.diagnoses.map((d) => ({
      id: d.id,
      code: d.code,
      description: d.description,
      type: d.type,
      createdAt: d.createdAt.toISOString(),
    })),
  };
}

export async function listPatientEncounters(patientId: string) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, deletedAt: null } });
  if (!patient) throw new AppError(404, 'NOT_FOUND', 'Patient not found');

  const items = await prisma.encounter.findMany({
    where: { patientId },
    include: encounterInclude,
    orderBy: { createdAt: 'desc' },
  });
  return items.map(formatEncounter);
}

export async function createEncounter(input: CreateEncounterInput) {
  await assertRefs(input.patientId, input.doctorId, input.departmentId);

  const encounter = await prisma.encounter.create({
    data: {
      patientId: input.patientId,
      doctorId: input.doctorId,
      departmentId: input.departmentId,
      type: input.type ?? 'OPD',
      chiefComplaint: input.chiefComplaint,
    },
    include: encounterInclude,
  });

  logger.info({ encounterId: encounter.id }, 'Encounter created');
  return formatEncounter(encounter);
}

export async function updateEncounter(id: string, input: UpdateEncounterInput) {
  const existing = await prisma.encounter.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Encounter not found');
  if (existing.status === 'SIGNED') {
    throw new AppError(400, 'ENCOUNTER_LOCKED', 'Signed encounters cannot be modified');
  }

  const encounter = await prisma.encounter.update({
    where: { id },
    data: {
      type: input.type,
      status: input.status,
      chiefComplaint: input.chiefComplaint,
    },
    include: encounterInclude,
  });

  return formatEncounter(encounter);
}

export async function addVitals(encounterId: string, input: VitalSignInput) {
  const encounter = await prisma.encounter.findUnique({ where: { id: encounterId } });
  if (!encounter) throw new AppError(404, 'NOT_FOUND', 'Encounter not found');
  if (encounter.status === 'SIGNED') {
    throw new AppError(400, 'ENCOUNTER_LOCKED', 'Signed encounters cannot be modified');
  }

  const vital = await prisma.vitalSign.create({
    data: {
      encounterId,
      bpSystolic: input.bpSystolic,
      bpDiastolic: input.bpDiastolic,
      pulse: input.pulse,
      temperature: input.temperature,
      weight: input.weight,
      height: input.height,
      spO2: input.spO2,
    },
  });

  return {
    id: vital.id,
    bpSystolic: vital.bpSystolic,
    bpDiastolic: vital.bpDiastolic,
    pulse: vital.pulse,
    temperature: vital.temperature ? Number(vital.temperature) : null,
    weight: vital.weight ? Number(vital.weight) : null,
    height: vital.height ? Number(vital.height) : null,
    spO2: vital.spO2,
    recordedAt: vital.recordedAt.toISOString(),
  };
}

export async function addNote(encounterId: string, authorId: string, input: CreateClinicalNoteInput) {
  const encounter = await prisma.encounter.findUnique({ where: { id: encounterId } });
  if (!encounter) throw new AppError(404, 'NOT_FOUND', 'Encounter not found');
  if (encounter.status === 'SIGNED') {
    throw new AppError(400, 'ENCOUNTER_LOCKED', 'Signed encounters cannot be modified');
  }

  const note = await prisma.clinicalNote.create({
    data: {
      encounterId,
      authorId,
      type: input.type ?? 'GENERAL',
      content: input.content,
      isPrivate: input.isPrivate ?? false,
    },
    include: { author: { select: { id: true, name: true } } },
  });

  return {
    id: note.id,
    type: note.type,
    content: note.content,
    isPrivate: note.isPrivate,
    author: note.author,
    createdAt: note.createdAt.toISOString(),
  };
}

export async function addDiagnosis(encounterId: string, input: CreateDiagnosisInput) {
  const encounter = await prisma.encounter.findUnique({ where: { id: encounterId } });
  if (!encounter) throw new AppError(404, 'NOT_FOUND', 'Encounter not found');
  if (encounter.status === 'SIGNED') {
    throw new AppError(400, 'ENCOUNTER_LOCKED', 'Signed encounters cannot be modified');
  }

  const diagnosis = await prisma.diagnosis.create({
    data: {
      encounterId,
      code: input.code,
      description: input.description,
      type: input.type ?? 'PRIMARY',
    },
  });

  return {
    id: diagnosis.id,
    code: diagnosis.code,
    description: diagnosis.description,
    type: diagnosis.type,
    createdAt: diagnosis.createdAt.toISOString(),
  };
}

export async function signEncounter(encounterId: string, userId: string) {
  const encounter = await prisma.encounter.findUnique({ where: { id: encounterId } });
  if (!encounter) throw new AppError(404, 'NOT_FOUND', 'Encounter not found');
  if (encounter.status === 'SIGNED') {
    throw new AppError(400, 'ALREADY_SIGNED', 'Encounter is already signed');
  }

  const updated = await prisma.encounter.update({
    where: { id: encounterId },
    data: { status: 'SIGNED', signedAt: new Date(), signedById: userId },
    include: encounterInclude,
  });

  return formatEncounter(updated);
}
