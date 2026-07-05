import { prisma, type Prisma } from '@delta-hms/database';
import type {
  CreateImagingOrderInput,
  CreateImagingStudyInput,
  ImagingListQuery,
  ImagingReportInput,
  UpdateImagingOrderInput,
} from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';

const orderInclude = {
  patient: { select: { id: true, patientNumber: true, name: true } },
  doctor: { select: { id: true, name: true } },
  study: { select: { id: true, code: true, name: true, modality: true } },
  report: true,
} satisfies Prisma.ImagingOrderInclude;

export async function listImagingStudies() {
  const studies = await prisma.imagingStudy.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: { name: 'asc' },
  });
  return studies.map((s) => ({
    id: s.id,
    code: s.code,
    name: s.name,
    modality: s.modality,
    price: Number(s.price),
  }));
}

export async function createImagingStudy(input: CreateImagingStudyInput) {
  const code = input.code.toUpperCase();
  const study = await prisma.imagingStudy.create({
    data: { code, name: input.name, modality: input.modality, price: input.price ?? 0 },
  });
  return { id: study.id, code: study.code, name: study.name, price: Number(study.price) };
}

export async function listImagingOrders(query: ImagingListQuery) {
  const { page, limit, patientId, status } = query;
  const skip = (page - 1) * limit;
  const where: Prisma.ImagingOrderWhereInput = {
    ...(patientId ? { patientId } : {}),
    ...(status ? { status } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.imagingOrder.findMany({ where, include: orderInclude, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.imagingOrder.count({ where }),
  ]);
  return {
    items: items.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      patient: o.patient,
      doctor: o.doctor,
      study: o.study,
      scheduledAt: o.scheduledAt?.toISOString() ?? null,
      createdAt: o.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getImagingOrderById(id: string) {
  const order = await prisma.imagingOrder.findUnique({ where: { id }, include: orderInclude });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Imaging order not found');
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    patient: order.patient,
    doctor: order.doctor,
    study: order.study,
    scheduledAt: order.scheduledAt?.toISOString() ?? null,
    report: order.report
      ? {
          findings: order.report.findings,
          impression: order.report.impression,
          reportedAt: order.report.reportedAt.toISOString(),
        }
      : null,
    createdAt: order.createdAt.toISOString(),
  };
}

export async function createImagingOrder(input: CreateImagingOrderInput) {
  const patient = await prisma.patient.findFirst({ where: { id: input.patientId, deletedAt: null } });
  if (!patient) throw new AppError(400, 'INVALID_PATIENT', 'Patient not found');

  const study = await prisma.imagingStudy.findFirst({
    where: { id: input.studyId, deletedAt: null, isActive: true },
  });
  if (!study) throw new AppError(400, 'INVALID_STUDY', 'Imaging study not found');

  const orderNumber = await nextDocumentNumber('VOUCHER', 'IMG');
  const order = await prisma.imagingOrder.create({
    data: {
      orderNumber,
      patientId: input.patientId,
      doctorId: input.doctorId,
      encounterId: input.encounterId,
      studyId: input.studyId,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : undefined,
      status: input.scheduledAt ? 'SCHEDULED' : 'ORDERED',
    },
    include: orderInclude,
  });

  return getImagingOrderById(order.id);
}

export async function updateImagingOrder(id: string, input: UpdateImagingOrderInput) {
  const order = await prisma.imagingOrder.findUnique({ where: { id } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Imaging order not found');

  await prisma.imagingOrder.update({
    where: { id },
    data: {
      status: input.status,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : undefined,
    },
  });

  return getImagingOrderById(id);
}

export async function submitImagingReport(id: string, input: ImagingReportInput) {
  const order = await prisma.imagingOrder.findUnique({ where: { id } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Imaging order not found');
  if (order.status === 'CANCELLED') throw new AppError(400, 'INVALID_STATUS', 'Order is cancelled');

  await prisma.$transaction([
    prisma.imagingReport.upsert({
      where: { orderId: id },
      create: { orderId: id, findings: input.findings, impression: input.impression },
      update: { findings: input.findings, impression: input.impression, reportedAt: new Date() },
    }),
    prisma.imagingOrder.update({ where: { id }, data: { status: 'REPORTED' } }),
  ]);

  return getImagingOrderById(id);
}

export async function getImagingOrderPrintData(id: string) {
  const order = await getImagingOrderById(id);
  const settings = await prisma.hospitalSettings.findUnique({ where: { id: 'singleton' } });
  return { hospital: settings, order };
}
