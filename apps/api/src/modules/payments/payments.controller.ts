import type { NextFunction, Request, Response } from 'express';
import type { CreatePaymentInput, CreateRefundInput, PaymentListQuery } from '@delta-hms/shared';
import * as printService from '../print/print.service.js';
import * as paymentsService from './payments.service.js';

export async function listPayments(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: PaymentListQuery }).validatedQuery!;
    const result = await paymentsService.listPayments(query);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function createPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const idempotencyKey = req.header('X-Idempotency-Key') ?? undefined;
    const data = await paymentsService.createPayment(
      req.body as CreatePaymentInput,
      req.user!.sub,
      idempotencyKey,
    );
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getOutstanding(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await paymentsService.getOutstanding();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getDailySummary(req: Request, res: Response, next: NextFunction) {
  try {
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    const data = await paymentsService.getDailySummary(date);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createRefund(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await paymentsService.createRefund(req.body as CreateRefundInput, req.user!.sub);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function approveRefund(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await paymentsService.approveRefund(String(req.params.id), req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function printPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await printService.getPrintDocument('payment', String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
