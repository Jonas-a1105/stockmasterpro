import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CommonService } from '../common/common.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Decimal } from 'decimal.js';

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly common: CommonService,
  ) {}

  async findAll(search?: string) {
    const where: any = { deletedAt: null };
    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { rif: { contains: search, mode: 'insensitive' } },
      ];
    }

    const clients = await this.prisma.clients.findMany({
      where,
      orderBy: { id: 'desc' },
    });

    const clientIds = clients.map((c) => c.id);
    const transactionsMap = new Map();
    const chunkSize = 400;

    for (let i = 0; i < clientIds.length; i += chunkSize) {
      const chunk = clientIds.slice(i, i + chunkSize);
      const txs = await this.prisma.client_transactions.findMany({
        where: {
          clientId: { in: chunk },
          tipo: 'VENTA_CREDITO',
        },
        orderBy: { id: 'desc' },
      });
      for (const tx of txs) {
        if (!transactionsMap.has(tx.clientId)) {
          transactionsMap.set(tx.clientId, tx);
        }
      }
    }

    return clients.map((client) => {
      const lastTx = transactionsMap.get(client.id);
      const isOverdue =
        lastTx?.fechaVencimiento &&
        new Date(lastTx.fechaVencimiento) < new Date();
      return {
        ...client,
        isOverdue: !!isOverdue,
        lastDueDate: lastTx?.fechaVencimiento,
        client_transactions: lastTx ? [lastTx] : [],
      };
    });
  }

  async findOne(id: number) {
    const client = await this.prisma.clients.findFirst({
      where: { id, deletedAt: null },
      include: {
        client_transactions: {
          orderBy: { id: 'desc' },
          take: 50,
        },
      },
    });

    if (!client) throw new NotFoundException('Cliente no encontrado');
    return client;
  }

  async create(dto: CreateClientDto, tx?: any) {
    const prisma = tx || this.prisma;
    const client = await prisma.clients.create({
      data: {
        ...dto,
        createdAt: new Date().toISOString(),
      },
    });

    await this.common.logAudit(
      null,
      'CREACIÓN_CLIENTE',
      'CLIENTES',
      {
        nombre: dto.nombre,
        rif: dto.rif,
      },
      tx,
    );
    return client;
  }

  async update(id: number, dto: UpdateClientDto, tx?: any) {
    const prisma = tx || this.prisma;
    const existing = await prisma.clients.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundException('Cliente no encontrado');

    const updated = await prisma.clients.update({
      where: { id },
      data: dto,
    });

    await this.common.logAudit(
      null,
      'EDICIÓN_CLIENTE',
      'CLIENTES',
      {
        before: existing,
        after: updated,
      },
      tx,
    );
    return updated;
  }

  async remove(id: number, tx?: any) {
    const prisma = tx || this.prisma;
    await prisma.clients.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.common.logAudit(
      null,
      'ELIMINACIÓN_CLIENTE',
      'CLIENTES',
      { id },
      tx,
    );
    return { success: true };
  }

  async getTransactions(id: number) {
    const client = await this.prisma.clients.findFirst({ where: { id, deletedAt: null } });
    if (!client) throw new NotFoundException('Cliente no encontrado');

    return this.prisma.client_transactions.findMany({
      where: { clientId: id },
      orderBy: { id: 'desc' },
      take: 50,
    });
  }

  async createPayment(
    clientId: number,
    dto: CreatePaymentDto,
    userId?: number,
    tx?: any,
  ) {
    const executeAction = async (prismaTx: any) => {
      const client = await prismaTx.clients.findFirst({
        where: { id: clientId, deletedAt: null },
      });
      if (!client) throw new NotFoundException('Cliente no encontrado');

      // Buscar sesión de caja activa para este usuario
      let activeCashSession = null;
      if (userId) {
        activeCashSession = await prismaTx.cashSession.findFirst({
          where: {
            userId,
            status: 'OPEN',
          },
        });
      }

      const monto = new Decimal(dto.monto);
      const currentBalance = new Decimal(client.saldo || 0);
      const newBalance = currentBalance.minus(monto);

      // Create transaction record
      const transaction = await prismaTx.client_transactions.create({
        data: {
          clientId,
          monto: monto.toNumber(),
          tipo: 'ABONO',
          descripcion:
            dto.notas ||
            `Pago: ${dto.metodoPago || 'N/A'} - Ref: ${dto.referencia || 'N/A'}`,
          fecha: dto.fecha || new Date().toISOString(),
          saldoResultante: newBalance.toNumber(),
          cashSessionId: activeCashSession?.id,
        },
      });

      if (dto.metodoPago === 'EFECTIVO' && activeCashSession) {
        await prismaTx.cash_movements.create({
          data: {
            cashSessionId: activeCashSession.id,
            type: 'IN',
            amount: monto.toNumber(),
            description: `Abono de Cliente #${clientId} en Efectivo`,
          },
        });
      }

      // Update client balance
      await prismaTx.clients.update({
        where: { id: clientId },
        data: { saldo: newBalance.toNumber() },
      });

      await this.common.logAudit(
        null,
        'PAGO_CLIENTE',
        'FINANZAS',
        {
          clientId,
          monto: dto.monto,
          metodoPago: dto.metodoPago,
          referencia: dto.referencia,
        },
        prismaTx,
      );

      return { success: true, transaction };
    };

    if (tx) {
      return executeAction(tx);
    } else {
      return this.prisma.$transaction((prismaTx) => executeAction(prismaTx));
    }
  }

  async getDebtorsReport() {
    const clients = await this.prisma.clients.findMany({
      where: {
        saldo: { gt: 0 },
        deletedAt: null,
      },
      orderBy: { saldo: 'desc' },
    });

    const clientIds = clients.map((c) => c.id);
    const transactionsMap = new Map();
    const chunkSize = 400;

    for (let i = 0; i < clientIds.length; i += chunkSize) {
      const chunk = clientIds.slice(i, i + chunkSize);
      const txs = await this.prisma.client_transactions.findMany({
        where: {
          clientId: { in: chunk },
          tipo: 'VENTA_CREDITO',
        },
        orderBy: { id: 'desc' },
      });
      for (const tx of txs) {
        if (!transactionsMap.has(tx.clientId)) {
          transactionsMap.set(tx.clientId, tx);
        }
      }
    }

    return clients.map((client) => {
      const lastTx = transactionsMap.get(client.id);
      return {
        ...client,
        client_transactions: lastTx ? [lastTx] : [],
      };
    });
  }
}
