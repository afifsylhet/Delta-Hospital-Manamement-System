import type { NextFunction, Request, Response } from 'express';
import type { CreateLeaveRequestInput, LeaveBalanceQuery, LeaveListQuery, RejectLeaveRequestInput } from '@delta-hms/shared';
import * as leaveService from './leave.service.js';

export async function listLeaveRequests(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: LeaveListQuery }).validatedQuery!;
    const data = await leaveService.listLeaveRequests(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createLeaveRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await leaveService.createLeaveRequest(req.user!.sub, req.body as CreateLeaveRequestInput);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function approveLeaveRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await leaveService.approveLeaveRequest(String(req.params.id), req.user!.sub);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function rejectLeaveRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await leaveService.rejectLeaveRequest(
      String(req.params.id),
      req.user!.sub,
      req.body as RejectLeaveRequestInput,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listLeaveBalances(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: LeaveBalanceQuery }).validatedQuery ?? {};
    const data = await leaveService.listLeaveBalances(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
