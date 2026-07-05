import { prisma } from '@delta-hms/database';
import type {
  CreateSalaryDisbursementInput,
  CreateWithdrawalInput,
  ProfitTransactionQuery,
} from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { sumMoney, toMoney } from '../../utils/money.js';
import { getProfitLoss } from '../accounting/accounting.service.js';

export async function getCurrentBalance() {
  const pl = await getProfitLoss({});
  const [withdrawals, salaries] = await Promise.all([
    prisma.profitWithdrawal.findMany(),
    prisma.salaryDisbursement.findMany(),
  ]);

  const totalWithdrawn = sumMoney(withdrawals.map((w) => Number(w.amount)));
  const totalSalaries = sumMoney(salaries.map((s) => Number(s.netAmount)));
  const accruedProfit = pl.netProfit;
  const currentBalance = toMoney(accruedProfit - totalWithdrawn - totalSalaries);

  return {
    currentBalance,
    accruedProfit,
    totalWithdrawn,
    totalSalaries,
    lastWithdrawal: withdrawals[0]?.createdAt.toISOString() ?? null,
    lastSalary: salaries[0]?.createdAt.toISOString() ?? null,
  };
}

async function assertSufficientBalance(amount: number) {
  const { currentBalance } = await getCurrentBalance();
  if (amount > currentBalance) {
    throw new AppError(422, 'INSUFFICIENT_BALANCE', `Amount exceeds current profit balance (${currentBalance})`);
  }
}

export async function createWithdrawal(input: CreateWithdrawalInput, createdById: string) {
  await assertSufficientBalance(input.amount);

  const withdrawal = await prisma.profitWithdrawal.create({
    data: {
      amount: input.amount,
      withdrawalDate: new Date(input.withdrawalDate),
      recipientName: input.recipientName,
      paymentMethod: input.paymentMethod,
      notes: input.notes,
      createdById,
    },
  });

  return {
    id: withdrawal.id,
    amount: Number(withdrawal.amount),
    withdrawalDate: withdrawal.withdrawalDate.toISOString().slice(0, 10),
    recipientName: withdrawal.recipientName,
    createdAt: withdrawal.createdAt.toISOString(),
  };
}

export async function createSalaryDisbursement(input: CreateSalaryDisbursementInput, createdById: string) {
  const staff = await prisma.user.findFirst({
    where: { id: input.staffUserId, deletedAt: null, status: 'ACTIVE' },
  });
  if (!staff) throw new AppError(400, 'INVALID_STAFF', 'Staff member must be active');

  const netAmount = toMoney(input.grossAmount - (input.deductions ?? 0));
  if (netAmount <= 0) throw new AppError(400, 'INVALID_NET', 'Net salary must be positive');

  const duplicate = await prisma.salaryDisbursement.findUnique({
    where: {
      staffUserId_payPeriodMonth_payPeriodYear: {
        staffUserId: input.staffUserId,
        payPeriodMonth: input.payPeriodMonth,
        payPeriodYear: input.payPeriodYear,
      },
    },
  });
  if (duplicate) throw new AppError(409, 'DUPLICATE_SALARY', 'Salary already disbursed for this period');

  await assertSufficientBalance(netAmount);

  const disbursement = await prisma.salaryDisbursement.create({
    data: {
      staffUserId: input.staffUserId,
      payPeriodMonth: input.payPeriodMonth,
      payPeriodYear: input.payPeriodYear,
      grossAmount: input.grossAmount,
      deductions: input.deductions ?? 0,
      netAmount,
      paymentDate: new Date(input.paymentDate),
      paymentMethod: input.paymentMethod,
      notes: input.notes,
      createdById,
    },
    include: { staffUser: { select: { id: true, name: true, email: true } } },
  });

  return {
    id: disbursement.id,
    staffUser: disbursement.staffUser,
    payPeriodMonth: disbursement.payPeriodMonth,
    payPeriodYear: disbursement.payPeriodYear,
    grossAmount: Number(disbursement.grossAmount),
    deductions: Number(disbursement.deductions),
    netAmount: Number(disbursement.netAmount),
    paymentDate: disbursement.paymentDate.toISOString().slice(0, 10),
    createdAt: disbursement.createdAt.toISOString(),
  };
}

export async function listTransactions(query: ProfitTransactionQuery) {
  const { page, limit, type, from, to } = query;
  const dateFilter =
    from || to
      ? {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to ? { lte: new Date(to) } : {}),
        }
      : undefined;

  const withdrawals =
    type === 'SALARY'
      ? []
      : await prisma.profitWithdrawal.findMany({
          where: dateFilter ? { withdrawalDate: dateFilter } : undefined,
          orderBy: { createdAt: 'desc' },
        });

  const salaries =
    type === 'WITHDRAWAL'
      ? []
      : await prisma.salaryDisbursement.findMany({
          where: dateFilter ? { paymentDate: dateFilter } : undefined,
          include: { staffUser: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        });

  const combined = [
    ...withdrawals.map((w) => ({
      id: w.id,
      type: 'WITHDRAWAL' as const,
      amount: Number(w.amount),
      date: w.withdrawalDate.toISOString().slice(0, 10),
      label: w.recipientName,
      createdAt: w.createdAt.toISOString(),
    })),
    ...salaries.map((s) => ({
      id: s.id,
      type: 'SALARY' as const,
      amount: Number(s.netAmount),
      date: s.paymentDate.toISOString().slice(0, 10),
      label: s.staffUser.name,
      createdAt: s.createdAt.toISOString(),
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const skip = (page - 1) * limit;
  const items = combined.slice(skip, skip + limit);

  return { items, total: combined.length, page, limit, totalPages: Math.ceil(combined.length / limit) };
}

export async function getSummary() {
  const balance = await getCurrentBalance();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);

  const monthTx = await listTransactions({ page: 1, limit: 1000, from: monthStart });
  const monthWithdrawn = sumMoney(
    monthTx.items.filter((t) => t.type === 'WITHDRAWAL').map((t) => t.amount),
  );
  const monthSalaries = sumMoney(
    monthTx.items.filter((t) => t.type === 'SALARY').map((t) => t.amount),
  );

  return { ...balance, monthWithdrawn, monthSalaries };
}
