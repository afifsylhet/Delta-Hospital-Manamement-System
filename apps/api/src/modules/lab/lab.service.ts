import { prisma, type LabResultFlag, type Prisma } from '@delta-hms/database';
import type {
  CompleteLabOrderInput,
  CreateLabOrderInput,
  CreateLabTestInput,
  LabListQuery,
  LabResultInput,
  UpdateLabOrderInput,
} from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';

function computeFlag(value: number, min: number | null, max: number | null): LabResultFlag {
  if (min != null && value < min) return 'LOW';
  if (max != null && value > max) return 'HIGH';
  return 'NORMAL';
}

export async function listLabTests() {
  const tests = await prisma.labTest.findMany({
    where: { deletedAt: null, isActive: true },
    include: { parameters: true },
    orderBy: { name: 'asc' },
  });
  return tests.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    category: t.category,
    price: Number(t.price),
    parameters: t.parameters.map((p) => ({
      id: p.id,
      name: p.name,
      unit: p.unit,
      referenceMin: p.referenceMin ? Number(p.referenceMin) : null,
      referenceMax: p.referenceMax ? Number(p.referenceMax) : null,
    })),
  }));
}

export async function createLabTest(input: CreateLabTestInput) {
  const code = input.code.toUpperCase();
  const test = await prisma.labTest.create({
    data: {
      code,
      name: input.name,
      category: input.category,
      price: input.price ?? 0,
      parameters: { create: (input.parameters ?? []).map((p) => ({ name: p.name, unit: p.unit, referenceMin: p.referenceMin, referenceMax: p.referenceMax })) },
    },
    include: { parameters: true },
  });
  return { id: test.id, code: test.code, name: test.name, price: Number(test.price) };
}

const orderInclude = {
  patient: { select: { id: true, patientNumber: true, name: true } },
  doctor: { select: { id: true, name: true } },
  items: { include: { test: { select: { id: true, code: true, name: true } }, results: { include: { parameter: true } } } },
  report: true,
} satisfies Prisma.LabOrderInclude;

export async function listLabOrders(query: LabListQuery) {
  const { page, limit, patientId, status } = query;
  const skip = (page - 1) * limit;
  const where: Prisma.LabOrderWhereInput = {
    ...(patientId ? { patientId } : {}),
    ...(status ? { status } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.labOrder.findMany({ where, include: orderInclude, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.labOrder.count({ where }),
  ]);
  return {
    items: items.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      patient: o.patient,
      doctor: o.doctor,
      testCount: o.items.length,
      createdAt: o.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getLabOrderById(id: string) {
  const order = await prisma.labOrder.findUnique({ where: { id }, include: orderInclude });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Lab order not found');
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    patient: order.patient,
    doctor: order.doctor,
    sampleCollectedAt: order.sampleCollectedAt?.toISOString() ?? null,
    items: order.items.map((i) => ({
      id: i.id,
      test: i.test,
      price: Number(i.price),
      results: i.results.map((r) => ({
        parameterId: r.parameterId,
        parameter: r.parameter.name,
        value: r.value,
        flag: r.flag,
        unit: r.parameter.unit,
      })),
    })),
    report: order.report ? { conclusion: order.report.conclusion, reportedAt: order.report.reportedAt.toISOString() } : null,
    createdAt: order.createdAt.toISOString(),
  };
}

export async function createLabOrder(input: CreateLabOrderInput) {
  const patient = await prisma.patient.findFirst({ where: { id: input.patientId, deletedAt: null } });
  if (!patient) throw new AppError(400, 'INVALID_PATIENT', 'Patient not found');

  const tests = await prisma.labTest.findMany({ where: { id: { in: input.testIds }, deletedAt: null, isActive: true } });
  if (tests.length !== input.testIds.length) throw new AppError(400, 'INVALID_TEST', 'One or more tests not found');

  const orderNumber = await nextDocumentNumber('LAB_ORDER');
  const order = await prisma.labOrder.create({
    data: {
      orderNumber,
      patientId: input.patientId,
      doctorId: input.doctorId,
      encounterId: input.encounterId,
      items: { create: tests.map((t) => ({ testId: t.id, price: t.price })) },
    },
    include: orderInclude,
  });

  return getLabOrderById(order.id);
}

export async function updateLabOrder(id: string, input: UpdateLabOrderInput) {
  const order = await prisma.labOrder.findUnique({ where: { id } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Lab order not found');

  await prisma.labOrder.update({
    where: { id },
    data: {
      status: input.status,
      sampleCollectedAt: input.status === 'SAMPLE_COLLECTED' ? new Date() : undefined,
    },
  });

  return getLabOrderById(id);
}

export async function recordLabResults(orderId: string, input: LabResultInput) {
  const order = await prisma.labOrder.findUnique({ where: { id: orderId } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Lab order not found');
  if (order.status === 'COMPLETED' || order.status === 'CANCELLED') {
    throw new AppError(400, 'INVALID_STATUS', 'Order cannot be updated');
  }

  for (const r of input.results) {
    const param = await prisma.labTestParameter.findUnique({ where: { id: r.parameterId } });
    if (!param) continue;
    const numVal = parseFloat(r.value);
    const flag = Number.isNaN(numVal)
      ? 'NORMAL'
      : computeFlag(numVal, param.referenceMin ? Number(param.referenceMin) : null, param.referenceMax ? Number(param.referenceMax) : null);

    await prisma.labResult.upsert({
      where: { orderItemId_parameterId: { orderItemId: input.orderItemId, parameterId: r.parameterId } },
      create: { orderItemId: input.orderItemId, parameterId: r.parameterId, value: r.value, flag },
      update: { value: r.value, flag },
    });
  }

  if (order.status === 'ORDERED' || order.status === 'SAMPLE_COLLECTED') {
    await prisma.labOrder.update({ where: { id: orderId }, data: { status: 'IN_PROGRESS' } });
  }

  return getLabOrderById(orderId);
}

export async function completeLabOrder(id: string, input: CompleteLabOrderInput) {
  const order = await prisma.labOrder.findUnique({ where: { id } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Lab order not found');

  await prisma.$transaction([
    prisma.labOrder.update({ where: { id }, data: { status: 'COMPLETED' } }),
    prisma.labReport.upsert({
      where: { orderId: id },
      create: { orderId: id, conclusion: input.conclusion },
      update: { conclusion: input.conclusion, reportedAt: new Date() },
    }),
  ]);

  return getLabOrderById(id);
}
