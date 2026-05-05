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
    const where: any = {};
    if (search) {
      where.OR = [
        { nombre: { contains: search } },
        { rif: { contains: search } },
      ];
    }

    return this.prisma.clients.findMany({
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const client = await this.prisma.clients.findUnique({
      where: { id },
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
    const updated = await prisma.clients.update({
      where: { id },
      data: dto,
    });

    await this.common.logAudit(
      null,
      'EDICIÓN_CLIENTE',
      'CLIENTES',
      {
        id,
        nombre: updated.nombre,
      },
      tx,
    );
    return updated;
  }

  async remove(id: number, tx?: any) {
    const prisma = tx || this.prisma;
    await prisma.clients.delete({ where: { id } });
    await this.common.logAudit(null, 'ELIMINACIÓN_CLIENTE', 'CLIENTES', { id }, tx);
    return { success: true };
  }

  async getTransactions(id: number) {
    const client = await this.prisma.clients.findUnique({ where: { id } });
    if (!client) throw new NotFoundException('Cliente no encontrado');

    return this.prisma.client_transactions.findMany({
      where: { clientId: id },
      orderBy: { id: 'desc' },
      take: 50,
    });
  }

  async createPayment(clientId: number, dto: CreatePaymentDto, tx?: any) {
    const executeAction = async (prismaTx: any) => {
      const client = await prismaTx.clients.findUnique({
        where: { id: clientId },
      });
      if (!client) throw new NotFoundException('Cliente no encontrado');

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
        },
      });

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

}
