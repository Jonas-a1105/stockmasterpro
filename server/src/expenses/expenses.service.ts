import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CashService } from '../cash/cash.service';

@Injectable()
export class ExpensesService {
  constructor(
    private prisma: PrismaService,
    private cashService: CashService,
  ) {}

  async create(data: {
    description: string;
    amount: number;
    category: string;
    paymentMethod: string;
    userId: number;
  }) {
    let cashSessionId: number | null = null;

    // Si el pago es en efectivo, intentamos asociarlo a la sesión de caja abierta
    if (data.paymentMethod === 'EFECTIVO') {
      const activeSession = await this.cashService.getCurrentSession(
        data.userId,
      );
      if (activeSession) {
        cashSessionId = activeSession.id;
      }
    }

    return this.prisma.expense.create({
      data: {
        description: data.description,
        amount: data.amount,
        category: data.category,
        paymentMethod: data.paymentMethod,
        userId: data.userId,
        cashSessionId,
      },
    });
  }

  async findAll() {
    return this.prisma.expense.findMany({
      orderBy: { date: 'desc' },
      include: { user: { select: { nombre: true } } },
    });
  }

  async remove(id: number) {
    return this.prisma.expense.delete({ where: { id } });
  }
}
