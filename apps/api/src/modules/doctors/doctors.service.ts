import { prisma, type Prisma } from '@delta-hms/database';
import type { CreateDoctorInput, DoctorListQuery, UpdateDoctorInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { logger } from '../../utils/logger.js';

const doctorInclude = {
  department: { select: { id: true, name: true, code: true } },
  _count: { select: { encounters: true } },
} satisfies Prisma.DoctorInclude;

function formatDoctor(doctor: {
  id: string;
  userId: string | null;
  name: string;
  specialty: string | null;
  qualification: string | null;
  registrationNumber: string | null;
  departmentId: string | null;
  consultationFee: Prisma.Decimal;
  isActive: boolean;
  revisitPolicy: unknown;
  createdAt: Date;
  updatedAt: Date;
  department: { id: string; name: string; code: string } | null;
  _count?: { encounters: number };
}) {
  return {
    id: doctor.id,
    userId: doctor.userId,
    name: doctor.name,
    specialty: doctor.specialty,
    qualification: doctor.qualification,
    registrationNumber: doctor.registrationNumber,
    departmentId: doctor.departmentId,
    department: doctor.department,
    consultationFee: Number(doctor.consultationFee),
    isActive: doctor.isActive,
    revisitPolicy: doctor.revisitPolicy ?? null,
    encounterCount: doctor._count?.encounters ?? 0,
    createdAt: doctor.createdAt.toISOString(),
    updatedAt: doctor.updatedAt.toISOString(),
  };
}

async function assertUserAvailable(userId?: string | null, excludeDoctorId?: string) {
  if (!userId) return;
  const existing = await prisma.doctor.findFirst({
    where: { userId, deletedAt: null, id: excludeDoctorId ? { not: excludeDoctorId } : undefined },
  });
  if (existing) throw new AppError(409, 'USER_LINKED', 'Staff user is already linked to a doctor profile');
}

async function assertDepartment(departmentId?: string | null) {
  if (!departmentId) return;
  const dept = await prisma.department.findFirst({ where: { id: departmentId, deletedAt: null } });
  if (!dept) throw new AppError(400, 'INVALID_DEPARTMENT', 'Department not found');
}

export async function listDoctors(query: DoctorListQuery) {
  const { page, limit, q, departmentId, activeOnly } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.DoctorWhereInput = {
    deletedAt: null,
    ...(activeOnly ? { isActive: true } : {}),
    ...(departmentId ? { departmentId } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { specialty: { contains: q, mode: 'insensitive' } },
            { registrationNumber: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.doctor.findMany({ where, include: doctorInclude, orderBy: { name: 'asc' }, skip, take: limit }),
    prisma.doctor.count({ where }),
  ]);

  return {
    items: items.map(formatDoctor),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getDoctorById(id: string) {
  const doctor = await prisma.doctor.findFirst({
    where: { id, deletedAt: null },
    include: doctorInclude,
  });
  if (!doctor) throw new AppError(404, 'NOT_FOUND', 'Doctor not found');
  return formatDoctor(doctor);
}

export async function createDoctor(input: CreateDoctorInput) {
  await assertUserAvailable(input.userId);
  await assertDepartment(input.departmentId);

  const doctor = await prisma.doctor.create({
    data: {
      name: input.name,
      userId: input.userId,
      specialty: input.specialty,
      qualification: input.qualification,
      registrationNumber: input.registrationNumber,
      departmentId: input.departmentId,
      consultationFee: input.consultationFee ?? 0,
      isActive: input.isActive ?? true,
      revisitPolicy: input.revisitPolicy ?? undefined,
    },
    include: doctorInclude,
  });

  logger.info({ doctorId: doctor.id }, 'Doctor created');
  return formatDoctor(doctor);
}

export async function updateDoctor(id: string, input: UpdateDoctorInput) {
  const existing = await prisma.doctor.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Doctor not found');

  await assertUserAvailable(input.userId, id);
  await assertDepartment(input.departmentId);

  const doctor = await prisma.doctor.update({
    where: { id },
    data: {
      name: input.name,
      userId: input.userId,
      specialty: input.specialty,
      qualification: input.qualification,
      registrationNumber: input.registrationNumber,
      departmentId: input.departmentId,
      consultationFee: input.consultationFee,
      isActive: input.isActive,
      revisitPolicy: input.revisitPolicy ?? undefined,
    },
    include: doctorInclude,
  });

  return formatDoctor(doctor);
}

export async function deleteDoctor(id: string) {
  const doctor = await prisma.doctor.findFirst({
    where: { id, deletedAt: null },
    include: { _count: { select: { encounters: true } } },
  });
  if (!doctor) throw new AppError(404, 'NOT_FOUND', 'Doctor not found');
  if (doctor._count.encounters > 0) {
    throw new AppError(400, 'DOCTOR_IN_USE', 'Cannot delete doctor with encounters. Deactivate instead.');
  }

  await prisma.doctor.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
  return { message: 'Doctor deleted' };
}

export async function getDoctorStats(id: string) {
  const doctor = await prisma.doctor.findFirst({ where: { id, deletedAt: null } });
  if (!doctor) throw new AppError(404, 'NOT_FOUND', 'Doctor not found');

  const encounterCount = await prisma.encounter.count({ where: { doctorId: id } });
  return { encounterCount, revenue: 0 };
}
