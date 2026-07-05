import { prisma } from '@delta-hms/database';
import type { PrintDocumentType } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { wrapPrintDocument } from '../../utils/print-document.js';
import * as admissionsService from '../admissions/admissions.service.js';
import * as expensesService from '../expenses/expenses.service.js';
import * as invoicesService from '../invoices/invoices.service.js';
import * as labService from '../lab/lab.service.js';
import * as prescriptionsService from '../prescriptions/prescriptions.service.js';
import * as radiologyService from '../radiology/radiology.service.js';
import * as reportsService from '../reports/reports.service.js';
import * as patientsService from '../patients/patients.service.js';

const PRINT_PERMISSIONS: Record<PrintDocumentType, string> = {
  invoice: 'invoice.print',
  payment: 'payment.print',
  expense: 'expense.print',
  'lab-order': 'lab.print',
  'imaging-order': 'radiology.print',
  prescription: 'prescription.print',
  patient: 'patient.print',
  admission: 'admission.view',
  report: 'report.print',
};

export function getPrintPermission(type: PrintDocumentType) {
  return PRINT_PERMISSIONS[type];
}

export const PRINT_DOCUMENT_TYPES: { type: PrintDocumentType; label: string }[] = [
  { type: 'invoice', label: 'Invoice' },
  { type: 'payment', label: 'Payment Receipt' },
  { type: 'expense', label: 'Debit Voucher' },
  { type: 'lab-order', label: 'Lab Report' },
  { type: 'imaging-order', label: 'Imaging Report' },
  { type: 'prescription', label: 'Prescription' },
  { type: 'patient', label: 'Patient Card' },
  { type: 'admission', label: 'Admission Summary' },
  { type: 'report', label: 'Report Export' },
];

export function listPrintDocumentTypes() {
  return PRINT_DOCUMENT_TYPES;
}

async function fetchPaymentById(id: string) {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      invoice: {
        select: {
          id: true,
          invoiceNumber: true,
          grandTotal: true,
          patient: { select: { id: true, name: true, patientNumber: true } },
        },
      },
    },
  });
  if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment not found');
  return payment;
}

export async function getPrintDocument(type: PrintDocumentType, id: string, reportType?: string) {
  switch (type) {
    case 'invoice': {
      const invoice = await invoicesService.getInvoiceById(id);
      return wrapPrintDocument(type, invoice, {
        invoiceNumber: invoice.invoiceNumber,
        patientId: invoice.patient?.id,
        total: invoice.grandTotal,
        date: invoice.createdAt,
      });
    }
    case 'payment': {
      const payment = await fetchPaymentById(id);
      return wrapPrintDocument(type, payment, {
        voucherNumber: payment.receiptNumber,
        amount: Number(payment.amount),
        paidTo: payment.invoice.patient.name,
        date: payment.createdAt.toISOString().slice(0, 10),
      });
    }
    case 'expense': {
      const expense = await expensesService.getExpenseById(id);
      return wrapPrintDocument(type, expense, {
        voucherNumber: expense.voucherNumber,
        amount: expense.amount,
        paidTo: expense.paidTo,
        date: expense.date,
      });
    }
    case 'lab-order': {
      const order = await labService.getLabOrderById(id);
      return wrapPrintDocument(type, order);
    }
    case 'imaging-order': {
      const order = await radiologyService.getImagingOrderById(id);
      return wrapPrintDocument(type, order);
    }
    case 'prescription': {
      const prescription = await prescriptionsService.getPrescriptionById(id);
      return wrapPrintDocument(type, prescription);
    }
    case 'patient': {
      const patient = await patientsService.getPatientById(id);
      return wrapPrintDocument(type, patient);
    }
    case 'admission': {
      const admission = await admissionsService.getAdmissionById(id);
      return wrapPrintDocument(type, admission);
    }
    case 'report': {
      if (!reportType) throw new AppError(400, 'VALIDATION_ERROR', 'reportType query is required');
      const report = await reportsService.getReport(reportType, {});
      return wrapPrintDocument(type, report);
    }
    default:
      throw new AppError(400, 'VALIDATION_ERROR', 'Unsupported document type');
  }
}
