import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TreasuryService {
  constructor(private prisma: PrismaService) {}

  // ========== BANK ACCOUNTS ==========
  async getAccounts() {
    return this.prisma.bank_accounts.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { transfersFrom: true, transfersTo: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createAccount(dto: {
    name: string;
    currency?: string;
    balance?: number;
    accountNumber?: string;
  }) {
    return this.prisma.bank_accounts.create({
      data: {
        name: dto.name,
        currency: dto.currency ?? 'VES',
        balance: dto.balance ?? 0,
        accountNumber: dto.accountNumber,
      },
    });
  }

  async updateAccount(id: number, dto: {
    name?: string;
    currency?: string;
    accountNumber?: string;
    isActive?: boolean;
  }) {
    const account = await this.prisma.bank_accounts.findUnique({ where: { id } });
    if (!account) throw new NotFoundException('Cuenta bancaria no encontrada');
    return this.prisma.bank_accounts.update({ where: { id }, data: dto });
  }

  async deleteAccount(id: number) {
    const account = await this.prisma.bank_accounts.findUnique({ where: { id } });
    if (!account) throw new NotFoundException('Cuenta bancaria no encontrada');
    return this.prisma.bank_accounts.update({ where: { id }, data: { isActive: false } });
  }

  // ========== FUND TRANSFERS ==========
  async getTransfers(sourceId?: number, destinationId?: number) {
    return this.prisma.fund_transfers.findMany({
      where: {
        sourceId: sourceId || undefined,
        destinationId: destinationId || undefined,
      },
      include: {
        sourceAccount: { select: { id: true, name: true, currency: true } },
        destAccount: { select: { id: true, name: true, currency: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async createTransfer(dto: {
    sourceId: number;
    destinationId: number;
    amount: number;
    currency?: string;
    reference?: string;
    notes?: string;
  }) {
    if (dto.sourceId === dto.destinationId) {
      throw new BadRequestException('La cuenta origen y destino no pueden ser la misma');
    }
    if (dto.amount <= 0) throw new BadRequestException('El monto debe ser mayor a 0');

    return this.prisma.$transaction(async (tx) => {
      const source = await tx.bank_accounts.findUnique({ where: { id: dto.sourceId } });
      if (!source) throw new NotFoundException('Cuenta origen no encontrada');

      const dest = await tx.bank_accounts.findUnique({ where: { id: dto.destinationId } });
      if (!dest) throw new NotFoundException('Cuenta destino no encontrada');

      if (source.balance < dto.amount) {
        throw new BadRequestException(
          `Saldo insuficiente en "${source.name}". Disponible: ${source.balance}, Requerido: ${dto.amount}`,
        );
      }

      // Deduct from source
      await tx.bank_accounts.update({
        where: { id: dto.sourceId },
        data: { balance: { decrement: dto.amount } },
      });

      // Add to destination
      await tx.bank_accounts.update({
        where: { id: dto.destinationId },
        data: { balance: { increment: dto.amount } },
      });

      // Create transfer record
      return tx.fund_transfers.create({
        data: {
          sourceId: dto.sourceId,
          destinationId: dto.destinationId,
          amount: dto.amount,
          currency: dto.currency ?? source.currency,
          reference: dto.reference,
          notes: dto.notes,
        },
        include: {
          sourceAccount: true,
          destAccount: true,
        },
      });
    });
  }

  async getDashboard() {
    const accounts = await this.prisma.bank_accounts.findMany({ where: { isActive: true } });
    const totalByVES = accounts.filter(a => a.currency === 'VES').reduce((sum, a) => sum + a.balance, 0);
    const totalByUSD = accounts.filter(a => a.currency === 'USD').reduce((sum, a) => sum + a.balance, 0);

    const recentTransfers = await this.prisma.fund_transfers.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { sourceAccount: true, destAccount: true },
    });

    return {
      accounts,
      summary: { totalVES: totalByVES, totalUSD: totalByUSD, totalAccounts: accounts.length },
      recentTransfers,
    };
  }
}
