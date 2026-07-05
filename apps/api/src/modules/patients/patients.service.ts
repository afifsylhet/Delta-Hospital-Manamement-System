import { prisma, type BloodGroup, type Gender, type PatientStatus, type PatientType, type Prisma } from '@delta-hms/database';
import type {
  CreatePatientInput,
  PatientExportInput,
  PatientListQuery,
  PatientSearchQuery,
  UpdatePatientInput,
} from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';
import { logger } from '../../utils/logger.js';

function parseAllergies(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v) => typeof v === 'string') : [];
}

function formatPatient(patient: {
  id: string;
  patientNumber: string;
  name: string;
  phone: string;
  gender: Gender;
  dateOfBirth: Date | null;
  age: number | null;
  bloodGroup: BloodGroup | null;
  type: PatientType;
  status: PatientStatus;
  address: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  idProofType: string | null;
  idProofNumber: string | null;
  allergies: unknown;
  chronicConditions: unknown;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: patient.id,
    patientNumber: patient.patientNumber,
    name: patient.name,
    phone: patient.phone,
    gender: patient.gender,
    dateOfBirth: patient.dateOfBirth?.toISOString().slice(0, 10) ?? null,
    age: patient.age,
    bloodGroup: patient.bloodGroup,
    type: patient.type,
    status: patient.status,
    address: patient.address,
    emergencyContactName: patient.emergencyContactName,
    emergencyContactPhone: patient.emergencyContactPhone,
    emergencyContactRelation: patient.emergencyContactRelation,
    idProofType: patient.idProofType,
    idProofNumber: patient.idProofNumber,
    allergies: parseAllergies(patient.allergies),
    chronicConditions: parseAllergies(patient.chronicConditions),
    createdAt: patient.createdAt.toISOString(),
    updatedAt: patient.updatedAt.toISOString(),
  };
}

function buildWhere(query: { q?: string; type?: PatientType; status?: PatientStatus }) {
  const where: Prisma.PatientWhereInput = {
    deletedAt: null,
    ...(query.type ? { type: query.type } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: 'insensitive' } },
            { phone: { contains: query.q } },
            { patientNumber: { contains: query.q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  return where;
}

async function findDuplicatePhone(phone: string, excludeId?: string) {
  return prisma.patient.findFirst({
    where: { phone, deletedAt: null, id: excludeId ? { not: excludeId } : undefined },
    select: { id: true, patientNumber: true, name: true },
  });
}

function resolveDobAndAge(input: { dateOfBirth?: string | null; age?: number | null }) {
  let dateOfBirth: Date | null | undefined = undefined;
  let age: number | null | undefined = undefined;

  if (input.dateOfBirth) {
    dateOfBirth = new Date(input.dateOfBirth);
    const today = new Date();
    let computed = today.getFullYear() - dateOfBirth.getFullYear();
    const m = today.getMonth() - dateOfBirth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dateOfBirth.getDate())) computed--;
    age = computed;
  } else if (input.age != null) {
    age = input.age;
    dateOfBirth = null;
  }

  return { dateOfBirth, age };
}

export async function listPatients(query: PatientListQuery) {
  const { page, limit } = query;
  const skip = (page - 1) * limit;
  const where = buildWhere(query);

  const [items, total] = await Promise.all([
    prisma.patient.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.patient.count({ where }),
  ]);

  return {
    items: items.map(formatPatient),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function searchPatients(query: PatientSearchQuery) {
  const items = await prisma.patient.findMany({
    where: buildWhere({ q: query.q }),
    take: query.limit,
    orderBy: { name: 'asc' },
    select: { id: true, patientNumber: true, name: true, phone: true, type: true, status: true },
  });
  return items;
}

export async function getPatientById(id: string) {
  const patient = await prisma.patient.findFirst({ where: { id, deletedAt: null } });
  if (!patient) throw new AppError(404, 'NOT_FOUND', 'Patient not found');
  return formatPatient(patient);
}

export async function createPatient(input: CreatePatientInput) {
  const duplicate = await findDuplicatePhone(input.phone);
  const patientNumber = await nextDocumentNumber('PATIENT');
  const { dateOfBirth, age } = resolveDobAndAge(input);

  const patient = await prisma.patient.create({
    data: {
      patientNumber,
      name: input.name,
      phone: input.phone,
      gender: input.gender,
      dateOfBirth: dateOfBirth ?? null,
      age: age ?? input.age ?? null,
      bloodGroup: input.bloodGroup ?? null,
      type: input.type ?? 'OUTPATIENT',
      address: input.address,
      emergencyContactName: input.emergencyContactName,
      emergencyContactPhone: input.emergencyContactPhone,
      emergencyContactRelation: input.emergencyContactRelation,
      idProofType: input.idProofType,
      idProofNumber: input.idProofNumber,
      allergies: input.allergies ?? [],
      chronicConditions: input.chronicConditions ?? [],
    },
  });

  logger.info({ patientId: patient.id, patientNumber }, 'Patient created');
  return {
    patient: formatPatient(patient),
    warnings: duplicate
      ? [`A patient with phone ${input.phone} already exists (${duplicate.patientNumber} — ${duplicate.name})`]
      : [],
  };
}

export async function updatePatient(id: string, input: UpdatePatientInput) {
  const existing = await prisma.patient.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Patient not found');

  let warnings: string[] = [];
  if (input.phone && input.phone !== existing.phone) {
    const duplicate = await findDuplicatePhone(input.phone, id);
    if (duplicate) {
      warnings = [
        `A patient with phone ${input.phone} already exists (${duplicate.patientNumber} — ${duplicate.name})`,
      ];
    }
  }

  const dobAge = resolveDobAndAge(input);
  const patient = await prisma.patient.update({
    where: { id },
    data: {
      name: input.name,
      phone: input.phone,
      gender: input.gender,
      dateOfBirth: dobAge.dateOfBirth !== undefined ? dobAge.dateOfBirth : undefined,
      age: dobAge.age !== undefined ? dobAge.age : input.age,
      bloodGroup: input.bloodGroup,
      type: input.type,
      status: input.status,
      address: input.address,
      emergencyContactName: input.emergencyContactName,
      emergencyContactPhone: input.emergencyContactPhone,
      emergencyContactRelation: input.emergencyContactRelation,
      idProofType: input.idProofType,
      idProofNumber: input.idProofNumber,
      allergies: input.allergies,
      chronicConditions: input.chronicConditions,
    },
  });

  return { patient: formatPatient(patient), warnings };
}

export async function deletePatient(id: string) {
  const patient = await prisma.patient.findFirst({ where: { id, deletedAt: null } });
  if (!patient) throw new AppError(404, 'NOT_FOUND', 'Patient not found');

  await prisma.patient.update({
    where: { id },
    data: { deletedAt: new Date(), status: 'ARCHIVED' },
  });

  return { message: 'Patient archived' };
}

export async function getPatientTimeline(id: string) {
  const patient = await prisma.patient.findFirst({ where: { id, deletedAt: null } });
  if (!patient) throw new AppError(404, 'NOT_FOUND', 'Patient not found');

  const encounters = await prisma.encounter.findMany({
    where: { patientId: id },
    include: {
      doctor: { select: { id: true, name: true } },
      department: { select: { id: true, name: true, code: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return {
    encounters: encounters.map((e) => ({
      id: e.id,
      type: e.type,
      status: e.status,
      chiefComplaint: e.chiefComplaint,
      doctor: e.doctor,
      department: e.department,
      createdAt: e.createdAt.toISOString(),
    })),
    invoices: [],
    labOrders: [],
    prescriptions: [],
    admissions: [],
  };
}

export async function exportPatients(input: PatientExportInput) {
  const patients = await prisma.patient.findMany({
    where: buildWhere(input),
    orderBy: { name: 'asc' },
  });

  const header = 'Patient ID,Name,Phone,Gender,Age,Type,Status,Created At';
  const rows = patients.map((p) =>
    [
      p.patientNumber,
      `"${p.name.replace(/"/g, '""')}"`,
      p.phone,
      p.gender,
      p.age ?? '',
      p.type,
      p.status,
      p.createdAt.toISOString(),
    ].join(','),
  );

  return [header, ...rows].join('\n');
}
