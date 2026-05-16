import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CommonService } from '../common/common.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Decimal } from 'decimal.js';

@Injectable()
export class SuppliersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly common: CommonService,
  ) {}

  async findAll(search?: string) {
    const where: any = { deletedAt: null };
    if (search) {
      where.OR = [
        { nombre: { contains: search } },
        { rif: { contains: search } },
      ];
    }

    const suppliers = await this.prisma.suppliers.findMany({
      where,
      orderBy: { id: 'desc' },
    });

    const supplierIds = suppliers.map((s) => s.id);
    const transactionsMap = new Map();
    const chunkSize = 400;

    for (let i = 0; i < supplierIds.length; i += chunkSize) {
      const chunk = supplierIds.slice(i, i + chunkSize);
      const txs = await this.prisma.supplier_transactions.findMany({
        where: {
          supplierId: { in: chunk },
          tipo: 'COMPRA',
          fechaVencimiento: { not: null },
        },
        orderBy: { id: 'desc' },
      });
      for (const tx of txs) {
        if (!transactionsMap.has(tx.supplierId)) {
          transactionsMap.set(tx.supplierId, tx);
        }
      }
    }

    const today = new Date();
    return suppliers.map((s) => {
      let isOverdue = false;
      const lastTx = transactionsMap.get(s.id);
      if ((s.saldo || 0) > 0 && lastTx) {
        if (
          lastTx.fechaVencimiento &&
          new Date(lastTx.fechaVencimiento) < today
        ) {
          isOverdue = true;
        }
      }
      return {
        ...s,
        isOverdue,
        supplier_transactions: lastTx ? [lastTx] : [],
      };
    });
  }

  async getDebtReport() {
    const suppliers = await this.prisma.suppliers.findMany({
      where: {
        saldo: { gt: 0 },
        deletedAt: null,
      },
      orderBy: { saldo: 'desc' },
    });

    const supplierIds = suppliers.map((s) => s.id);
    const transactionsMap = new Map();
    const chunkSize = 400;

    for (let i = 0; i < supplierIds.length; i += chunkSize) {
      const chunk = supplierIds.slice(i, i + chunkSize);
      const txs = await this.prisma.supplier_transactions.findMany({
        where: {
          supplierId: { in: chunk },
          tipo: 'COMPRA',
          fechaVencimiento: { not: null },
        },
        orderBy: { id: 'desc' },
      });
      for (const tx of txs) {
        if (!transactionsMap.has(tx.supplierId)) {
          transactionsMap.set(tx.supplierId, tx);
        }
      }
    }

    return suppliers.map((s) => {
      const lastTx = transactionsMap.get(s.id);
      return {
        ...s,
        supplier_transactions: lastTx ? [lastTx] : [],
      };
    });
  }

  async findOne(id: number) {
    const supplier = await this.prisma.suppliers.findFirst({
      where: { id, deletedAt: null },
      include: {
        supplier_transactions: {
          orderBy: { id: 'desc' },
          take: 50,
        },
      },
    });

    if (!supplier) throw new NotFoundException('Proveedor no encontrado');
    return supplier;
  }

  async create(dto: CreateSupplierDto, tx?: any) {
    const prisma = tx || this.prisma;
    const supplier = await prisma.suppliers.create({
      data: {
        ...dto,
        createdAt: new Date().toISOString(),
      },
    });

    await this.common.logAudit(
      null,
      'CREACIÓN_PROVEEDOR',
      'PROVEEDORES',
      {
        nombre: dto.nombre,
        rif: dto.rif,
      },
      tx,
    );
    return supplier;
  }

  async update(id: number, dto: UpdateSupplierDto, tx?: any) {
    const prisma = tx || this.prisma;
    const existing = await prisma.suppliers.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundException('Proveedor no encontrado');

    const updated = await prisma.suppliers.update({
      where: { id },
      data: dto,
    });

    await this.common.logAudit(
      null,
      'EDICIÓN_PROVEEDOR',
      'PROVEEDORES',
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
    await prisma.suppliers.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.common.logAudit(
      null,
      'ELIMINACIÓN_PROVEEDOR',
      'PROVEEDORES',
      { id },
      tx,
    );
    return { success: true };
  }

  async getTransactions(id: number) {
    const supplier = await this.prisma.suppliers.findFirst({ where: { id, deletedAt: null } });
    if (!supplier) throw new NotFoundException('Proveedor no encontrado');

    return this.prisma.supplier_transactions.findMany({
      where: { supplierId: id },
      orderBy: { id: 'desc' },
      take: 50,
    });
  }

  async createPayment(
    supplierId: number,
    dto: CreatePaymentDto,
    userId?: number,
    tx?: any,
  ) {
    const executeAction = async (prismaTx: any) => {
      const supplier = await prismaTx.suppliers.findFirst({
        where: { id: supplierId, deletedAt: null },
      });
      if (!supplier) throw new NotFoundException('Proveedor no encontrado');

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
      const currentSaldo = supplier.saldo || 0;
      const newSaldo = new Decimal(currentSaldo).minus(monto).toNumber();

      // Create transaction record
      const transaction = await prismaTx.supplier_transactions.create({
        data: {
          supplierId,
          monto: monto.toNumber(),
          tipo: 'PAGO',
          descripcion:
            dto.notas ||
            `Pago: ${dto.metodoPago || 'N/A'} - Ref: ${dto.referencia || 'N/A'}`,
          fecha: dto.fecha || new Date().toISOString().split('T')[0],
          saldoResultante: newSaldo,
          cashSessionId: activeCashSession?.id,
        },
      });

      if (dto.metodoPago === 'EFECTIVO' && activeCashSession) {
        await prismaTx.cash_movements.create({
          data: {
            cashSessionId: activeCashSession.id,
            type: 'OUT',
            amount: monto.toNumber(),
            description: `Pago a Proveedor #${supplierId} en Efectivo`,
          },
        });
      }

      // Update supplier balance
      await prismaTx.suppliers.update({
        where: { id: supplierId },
        data: { saldo: newSaldo },
      });

      await this.common.logAudit(
        null,
        'PAGO_PROVEEDOR',
        'FINANZAS',
        {
          supplierId,
          monto: dto.monto,
          metodoPago: dto.metodoPago,
          referencia: dto.referencia,
          nuevoSaldo: newSaldo,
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
