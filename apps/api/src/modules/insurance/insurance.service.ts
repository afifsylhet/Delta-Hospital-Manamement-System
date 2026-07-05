import { prisma, type Prisma } from '@delta-hms/database';
import type {
  CreateInsuranceClaimInput,
  InsuranceClaimListQuery,
  UpdateInsuranceClaimInput,
} from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { nextDocumentNumber } from '../../utils/document-sequence.js';

const claimInclude = {
  patient: { select: { id: true, patientNumber: true, name: true } },
  invoice: { select: { id: true, invoiceNumber: true, grandTotal: true, balanceDue: true, status: true } },
  provider: { select: { id: true, name: true, code: true } },
} satisfies Prisma.InsuranceClaimInclude;

function formatClaim(c: {
  id: string;
  claimNumber: string;
  patientId: string;
  invoiceId: string;
  providerId: string;
  status: string;
  claimedAmount: Prisma.Decimal;
  approvedAmount: Prisma.Decimal | null;
  coverageAmount: Prisma.Decimal | null;
  patientResponsibility: Prisma.Decimal | null;
  submittedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  patient?: { id: string; patientNumber: string; name: string };
  invoice?: { id: string; invoiceNumber: string; grandTotal: Prisma.Decimal; balanceDue: Prisma.Decimal; status: string };
  provider?: { id: string; name: string; code: string };
}) {
  return {
    id: c.id,
    claimNumber: c.claimNumber,
    patientId: c.patientId,
    invoiceId: c.invoiceId,
    providerId: c.providerId,
    status: c.status,
    claimedAmount: Number(c.claimedAmount),
    approvedAmount: c.approvedAmount != null ? Number(c.approvedAmount) : null,
    coverageAmount: c.coverageAmount != null ? Number(c.coverageAmount) : null,
    patientResponsibility: c.patientResponsibility != null ? Number(c.patientResponsibility) : null,
    submittedAt: c.submittedAt?.toISOString() ?? null,
    notes: c.notes,
    patient: c.patient,
    invoice: c.invoice
      ? {
          ...c.invoice,
          grandTotal: Number(c.invoice.grandTotal),
          balanceDue: Number(c.invoice.balanceDue),
        }
      : undefined,
    provider: c.provider,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export async function listInsuranceProviders() {
  const providers = await prisma.insuranceProvider.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: { name: 'asc' },
  });
  return providers.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
    phone: p.phone,
    email: p.email,
    contactPerson: p.contactPerson,
  }));
}

export async function listInsuranceClaims(query: InsuranceClaimListQuery) {
  const { page, limit, patientId, providerId, status } = query;
  const skip = (page - 1) * limit;
  const where: Prisma.InsuranceClaimWhereInput = {
    ...(patientId ? { patientId } : {}),
    ...(providerId ? { providerId } : {}),
    ...(status ? { status } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.insuranceClaim.findMany({
      where,
      include: claimInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.insuranceClaim.count({ where }),
  ]);
  return {
    items: items.map(formatClaim),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getInsuranceClaimById(id: string) {
  const claim = await prisma.insuranceClaim.findUnique({ where: { id }, include: claimInclude });
  if (!claim) throw new AppError(404, 'NOT_FOUND', 'Insurance claim not found');
  return formatClaim(claim);
}

export async function createInsuranceClaim(input: CreateInsuranceClaimInput) {
  const [patient, invoice, provider] = await Promise.all([
    prisma.patient.findFirst({ where: { id: input.patientId, deletedAt: null } }),
    prisma.invoice.findUnique({ where: { id: input.invoiceId } }),
    prisma.insuranceProvider.findFirst({ where: { id: input.providerId, deletedAt: null, isActive: true } }),
  ]);

  if (!patient) throw new AppError(400, 'INVALID_PATIENT', 'Patient not found');
  if (!invoice) throw new AppError(400, 'INVALID_INVOICE', 'Invoice not found');
  if (invoice.patientId !== input.patientId) throw new AppError(400, 'INVOICE_MISMATCH', 'Invoice does not belong to patient');
  if (!provider) throw new AppError(400, 'INVALID_PROVIDER', 'Insurance provider not found');

  const claimNumber = await nextDocumentNumber('VOUCHER', 'CLM');
  const claim = await prisma.insuranceClaim.create({
    data: {
      claimNumber,
      patientId: input.patientId,
      invoiceId: input.invoiceId,
      providerId: input.providerId,
      claimedAmount: input.claimedAmount,
      coverageAmount: input.coverageAmount,
      notes: input.notes,
    },
    include: claimInclude,
  });

  return formatClaim(claim);
}

export async function updateInsuranceClaim(id: string, input: UpdateInsuranceClaimInput) {
  const claim = await prisma.insuranceClaim.findUnique({ where: { id } });
  if (!claim) throw new AppError(404, 'NOT_FOUND', 'Insurance claim not found');

  const updated = await prisma.insuranceClaim.update({
    where: { id },
    data: {
      status: input.status,
      approvedAmount: input.approvedAmount,
      coverageAmount: input.coverageAmount,
      patientResponsibility: input.patientResponsibility,
      submittedAt: input.submittedAt
        ? new Date(input.submittedAt)
        : input.status === 'SUBMITTED' && !claim.submittedAt
          ? new Date()
          : undefined,
      notes: input.notes,
    },
    include: claimInclude,
  });

  return formatClaim(updated);
}
