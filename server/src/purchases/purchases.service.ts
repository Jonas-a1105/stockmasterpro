import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CommonService } from '../common/common.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { Decimal } from 'decimal.js';
import { MovementsService } from '../movements/movements.service';

@Injectable()
export class PurchasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly common: CommonService,
    private readonly movements: MovementsService,
  ) {}

  async findAll() {
    return this.prisma.purchases.findMany({
      where: { deletedAt: null },
      orderBy: { id: 'desc' },
      take: 150,
      include: {
        supplier: true,
      },
    });
  }

  async create(dto: CreatePurchaseDto, userId?: number) {
    const fecha = new Date().toISOString().split('T')[0];

    // Buscar sesión de caja activa para este usuario
    let activeCashSession = null;
    if (userId) {
      activeCashSession = await this.prisma.cashSession.findFirst({
        where: {
          userId,
          status: 'OPEN',
        },
      });
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Crear la compra
      const purchase = await tx.purchases.create({
        data: {
          fecha,
          supplierId: dto.supplierId,
          total: dto.total,
          metodoPago: dto.metodoPago,
          referencia: dto.referencia || '',
          notas: dto.notas || '',
          status: 'COMPLETADA',
          cashSessionId: activeCashSession?.id,
        },
      });

      // 2. Procesar ítems e incrementar stock con trazabilidad de lotes
      for (const item of dto.items) {
        const subtotal = new Decimal(item.cantidad).mul(item.costo).toNumber();

        // Crear o identificar el lote
        const batchNumber = item.lote || `LOT-${new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14)}`;
        const expirationDate = item.vencimiento ? new Date(item.vencimiento) : null;

        const batch = await tx.product_batches.create({
          data: {
            productId: item.id,
            batchNumber,
            expirationDate,
            stock: item.cantidad,
          },
        });

        await tx.purchase_items.create({
          data: {
            purchaseId: purchase.id,
            productId: item.id,
            batchId: batch.id,
            cantidad: item.cantidad,
            costoUnitario: item.costo,
            subtotal,
          },
        });

        const product = await tx.products.update({
          where: { id: item.id },
          data: {
            stock: { increment: item.cantidad },
            costo: item.costo,
            notifiedLowStock: false, // Resetear alerta al recibir stock
          },
        });

        if (product.stock > 0 && product.estado === 'AGOTADO') {
          await tx.products.update({
            where: { id: item.id },
            data: {
              estado:
                product.stock <= (product.puntoReorden || 5) ? 'BAJO_STOCK' : 'DISPONIBLE',
            },
          });
        }

        await this.movements.create(
          {
            productId: item.id,
            batchId: batch.id,
            tipo: 'ENTRADA',
            cantidad: item.cantidad,
            motivo: `Compra #${purchase.id} (Lote: ${batchNumber})`,
            referenciaId: String(purchase.id),
          },
          tx,
        );
      }

      const supplier = await tx.suppliers.findFirst({
        where: { id: dto.supplierId, deletedAt: null },
      });
      if (!supplier) throw new NotFoundException('Proveedor no encontrado');

      const currentSaldo = supplier.saldo || 0;
      let creditAmount = 0;

      if (dto.metodoPago === 'CRÉDITO') {
        creditAmount = dto.total;
      }

      const newSaldo = new Decimal(currentSaldo).plus(creditAmount).toNumber();

      let fechaVencimiento = null;
      if (creditAmount > 0) {
        const diasCredito = supplier.diasCredito || 0;
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + diasCredito);
        fechaVencimiento = dueDate.toISOString().split('T')[0];
      }

      await tx.supplier_transactions.create({
        data: {
          supplierId: dto.supplierId,
          fecha,
          descripcion: `Compra #${purchase.id} ${creditAmount > 0 ? '(A CRÉDITO)' : ''}`,
          monto: dto.total,
          tipo: 'COMPRA',
          saldoResultante: newSaldo,
          fechaVencimiento,
          cashSessionId: activeCashSession?.id,
        },
      });

      await tx.suppliers.update({
        where: { id: dto.supplierId },
        data: {
          totalSuministrado: { increment: dto.total },
          ultimaCompra: fecha,
          saldo: newSaldo,
        },
      });

      // Si es en efectivo y hay caja abierta, registrar la salida
      if (dto.metodoPago === 'EFECTIVO' && activeCashSession) {
        await tx.cash_movements.create({
          data: {
            cashSessionId: activeCashSession.id,
            type: 'OUT',
            amount: dto.total,
            description: `Compra en Efectivo #${purchase.id} a ${dto.supplierId ? 'Proveedor' : 'Sin Proveedor'}`,
          },
        });
      }

      await this.common.logAudit(
        null,
        'COMPRA',
        'TRANSACCION',
        {
          purchaseId: purchase.id,
          total: dto.total,
        },
        tx,
      );
      return purchase;
    });
  }

  async findBySupplier(supplierId: number) {
    return this.prisma.purchases.findMany({
      where: { supplierId, deletedAt: null },
      orderBy: { id: 'desc' },
      take: 50,
    });
  }
}
