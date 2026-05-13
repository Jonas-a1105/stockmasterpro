import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PayrollService {
  constructor(private prisma: PrismaService) {}

  async getEmployees() {
    return this.prisma.users.findMany({
      select: {
        id: true,
        nombre: true,
        username: true,
        email: true,
        role: true,
        avatar: true,
        phone: true,
        address: true,
        baseSalary: true,
        status: true,
        createdAt: true,
        salary_payments: {
          orderBy: { fecha: 'desc' },
          take: 10,
        },
      },
    });
  }

  async getEmployeeStats(userId: number) {
    const payments = await this.prisma.salary_payments.findMany({
      where: { userId },
      orderBy: { fecha: 'desc' },
    });

    const totalPaid = payments.reduce((acc, curr) => acc + curr.monto, 0);

    return {
      totalPaid,
      paymentHistory: payments,
    };
  }

  async recordPayment(data: {
    userId: number;
    monto: number;
    periodo: string;
    metodoPago: string;
    referencia?: string;
    notas?: string;
  }) {
    return this.prisma.salary_payments.create({
      data: {
        userId: data.userId,
        monto: data.monto,
        periodo: data.periodo,
        metodoPago: data.metodoPago,
        referencia: data.referencia,
        notas: data.notas,
      },
    });
  }
}
