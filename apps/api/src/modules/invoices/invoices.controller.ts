import type { NextFunction, Request, Response } from 'express';
import type { CreateInvoiceInput, InvoiceListQuery, VoidInvoiceInput } from '@delta-hms/shared';
import { wrapPrintDocument } from '../../utils/print-document.js';
import * as invoicesService from './invoices.service.js';

export async function listInvoices(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: InvoiceListQuery }).validatedQuery!;
    const result = await invoicesService.listInvoices(query);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getInvoice(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invoicesService.getInvoiceById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function calculateInvoice(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invoicesService.previewInvoice(req.body as CreateInvoiceInput);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createInvoice(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invoicesService.createInvoice(req.body as CreateInvoiceInput, req.user!.sub);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function voidInvoice(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invoicesService.voidInvoice(
      String(req.params.id),
      req.body as VoidInvoiceInput,
      req.user!.sub,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function printInvoice(req: Request, res: Response, next: NextFunction) {
  try {
    const invoice = await invoicesService.getInvoiceById(String(req.params.id));
    const data = await wrapPrintDocument('invoice', invoice, {
      invoiceNumber: invoice.invoiceNumber,
      patientId: invoice.patientId,
      total: invoice.grandTotal,
      date: invoice.createdAt,
    });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
