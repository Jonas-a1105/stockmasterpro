import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CashService {
  constructor(private prisma: PrismaService) {}

  async getCurrentSession(userId: number) {
    const session = await this.prisma.cashSession.findFirst({
      where: {
        userId,
        status: 'OPEN',
      },
      include: {
        _count: {
          select: { sales: true },
        },
        movements: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!session) return null;

    const summaries = await this.calculateSummaries(session.id);

    // Live-calculated expected cash in drawer
    const expectedAmount =
      session.initialAmount +
      summaries.totalSalesCash +
      summaries.totalIncome -
      summaries.totalOutcome -
      summaries.totalExpensesCash;

    return { ...session, expectedAmount, summaries };
  }

  async openSession(userId: number, initialAmount: number, notes?: string) {
    const activeSession = await this.getCurrentSession(userId);
    if (activeSession) {
      throw new BadRequestException(
        'Ya existe una sesión de caja abierta para este usuario',
      );
    }

    return this.prisma.cashSession.create({
      data: {
        userId,
        initialAmount,
        notes,
        status: 'OPEN',
        expectedAmount: initialAmount,
      },
      include: {
        movements: true,
      },
    });
  }

  async addMovement(
    userId: number,
    type: string,
    amount: number,
    description: string,
  ) {
    const activeSession = await this.getCurrentSession(userId);
    if (!activeSession) {
      throw new BadRequestException('No hay una sesión de caja abierta');
    }

    if (amount <= 0) {
      throw new BadRequestException('El monto debe ser mayor a cero');
    }

    await this.prisma.cash_movements.create({
      data: {
        cashSessionId: activeSession.id,
        type,
        amount,
        description,
      },
    });

    return this.getCurrentSession(userId);
  }

  async closeSession(sessionId: number, actualAmount: number, notes?: string) {
    const session = await this.prisma.cashSession.findUnique({
      where: { id: sessionId },
      include: {
        sales: true,
        movements: true,
        expenses: true,
      },
    });

    if (!session || session.status === 'CLOSED') {
      throw new BadRequestException(
        'Sesión de caja no encontrada o ya cerrada',
      );
    }

    let summaries = await this.calculateSummaries(sessionId);

    const expectedAmount =
      session.initialAmount +
      summaries.totalSalesCash +
      summaries.totalIncome -
      summaries.totalOutcome -
      summaries.totalExpensesCash;

    const difference = actualAmount - expectedAmount;

    const sessionUpdated = await this.prisma.cashSession.update({
      where: { id: sessionId },
      data: {
        actualAmount,
        difference,
        expectedAmount,
        closingTime: new Date(),
        status: 'CLOSED',
        notes: notes || session.notes,
      },
      include: {
        sales: {
          include: {
            sale_items: {
              include: { product: { select: { nombre: true, sku: true } } },
            },
            client: { select: { nombre: true, rif: true } },
            sale_payments: true,
          },
        },
        purchases: {
          include: {
            supplier: { select: { nombre: true, rif: true } },
          },
        },
        client_transactions: {
          where: { tipo: 'ABONO' },
          include: { client: { select: { nombre: true } } },
        },
        supplier_transactions: {
          where: { tipo: 'PAGO' },
          include: { supplier: { select: { nombre: true } } },
        },
        movements: { orderBy: { createdAt: 'desc' } },
        expenses: { orderBy: { date: 'desc' } },
        user: { select: { nombre: true } },
      },
    });

    summaries = await this.calculateSummaries(sessionId);

    return {
      ...sessionUpdated,
      summaries,
    };
  }

  async getSessionById(sessionId: number) {
    const session = await this.prisma.cashSession.findUnique({
      where: { id: sessionId },
      include: {
        sales: {
          include: {
            sale_items: {
              include: { product: { select: { nombre: true, sku: true } } },
            },
            client: { select: { nombre: true, rif: true } },
            sale_payments: true,
          },
        },
        purchases: {
          include: {
            supplier: { select: { nombre: true, rif: true } },
          },
        },
        client_transactions: {
          where: { tipo: 'ABONO' },
          include: { client: { select: { nombre: true } } },
        },
        supplier_transactions: {
          where: { tipo: 'PAGO' },
          include: { supplier: { select: { nombre: true } } },
        },
        movements: { orderBy: { createdAt: 'desc' } },
        expenses: { orderBy: { date: 'desc' } },
        user: { select: { nombre: true } },
      },
    });

    if (!session) {
      throw new BadRequestException('Sesión no encontrada');
    }

    const summaries = await this.calculateSummaries(sessionId);

    return {
      ...session,
      summaries,
    };
  }

  private async calculateSummaries(sessionId: number) {
    const [
      creditSales,
      creditPurchases,
      abonosClients,
      pagosSuppliers,
      expenses,
      expensesCash,
      allSales,
      cashSales,
      movementsIn,
      movementsOut,
      methodBreakdown,
    ] = await Promise.all([
      this.prisma.sale_payments.aggregate({
        where: { sale: { cashSessionId: sessionId }, metodoPago: 'CRÉDITO' },
        _sum: { monto: true },
      }),
      this.prisma.purchases.aggregate({
        where: { cashSessionId: sessionId, metodoPago: 'CRÉDITO' },
        _sum: { total: true },
      }),
      this.prisma.client_transactions.aggregate({
        where: { cashSessionId: sessionId, tipo: 'ABONO' },
        _sum: { monto: true },
      }),
      this.prisma.supplier_transactions.aggregate({
        where: { cashSessionId: sessionId, tipo: 'PAGO' },
        _sum: { monto: true },
      }),
      this.prisma.expense.aggregate({
        where: { cashSessionId: sessionId },
        _sum: { amount: true },
      }),
      this.prisma.expense.aggregate({
        where: { cashSessionId: sessionId, paymentMethod: 'EFECTIVO' },
        _sum: { amount: true },
      }),
      this.prisma.sale_payments.aggregate({
        where: { sale: { cashSessionId: sessionId } },
        _sum: { monto: true },
      }),
      this.prisma.sale_payments.aggregate({
        where: { sale: { cashSessionId: sessionId }, metodoPago: 'EFECTIVO' },
        _sum: { monto: true },
      }),
      this.prisma.cash_movements.aggregate({
        where: { cashSessionId: sessionId, type: 'IN' },
        _sum: { amount: true },
      }),
      this.prisma.cash_movements.aggregate({
        where: { cashSessionId: sessionId, type: 'OUT' },
        _sum: { amount: true },
      }),
      this.prisma.sale_payments.groupBy({
        by: ['metodoPago'],
        where: { sale: { cashSessionId: sessionId } },
        _sum: { monto: true },
      }),
    ]);

    const breakdown = methodBreakdown.reduce((acc, curr) => {
      acc[curr.metodoPago] = curr._sum.monto || 0;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalCreditSales: creditSales._sum.monto || 0,
      totalCreditPurchases: creditPurchases._sum.total || 0,
      totalAbonosClients: abonosClients._sum.monto || 0,
      totalPagosSuppliers: pagosSuppliers._sum.monto || 0,
      totalExpenses: expenses._sum.amount || 0,
      totalExpensesCash: expensesCash._sum.amount || 0,
      totalSales: allSales._sum.monto || 0,
      totalSalesCash: cashSales._sum.monto || 0,
      totalIncome: movementsIn._sum.amount || 0,
      totalOutcome: movementsOut._sum.amount || 0,
      methodBreakdown: breakdown,
    };
  }

  async getSessionHistory(userId: number, limit = 10) {
    return this.prisma.cashSession.findMany({
      where: { userId },
      orderBy: { openingTime: 'desc' },
      take: limit,
      include: {
        _count: {
          select: { sales: true },
        },
      },
    });
  }
}
