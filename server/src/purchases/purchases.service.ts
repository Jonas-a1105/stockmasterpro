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
      orderBy: { id: 'desc' },
      take: 150,
      include: {
        supplier: true,
      },
    });
  }

  async create(dto: CreatePurchaseDto) {
    const fecha = new Date().toISOString().split('T')[0];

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
          status: 'COMPLETADO',
        },
      });

      // 2. Procesar ítems e incrementar stock
      for (const item of dto.items) {
        const subtotal = new Decimal(item.cantidad).mul(item.costo).toNumber();

        await tx.purchase_items.create({
          data: {
            purchaseId: purchase.id,
            productId: item.id,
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
          },
        });

        if (product.stock > 0 && product.estado === 'AGOTADO') {
          await tx.products.update({
            where: { id: item.id },
            data: {
              estado:
                product.stock <= product.stockMin ? 'BAJO_STOCK' : 'DISPONIBLE',
            },
          });
        }

        await this.movements.create(
          {
            productId: item.id,
            tipo: 'ENTRADA',
            cantidad: item.cantidad,
            motivo: `Compra #${purchase.id}`,
            referenciaId: String(purchase.id),
          },
          tx,
        );
      }

      await tx.supplier_transactions.create({
        data: {
          supplierId: dto.supplierId,
          fecha,
          descripcion: `Orden de Compra #${purchase.id}`,
          monto: dto.total,
          tipo: 'COMPRA',
        },
      });

      await tx.suppliers.update({
        where: { id: dto.supplierId },
        data: {
          totalSuministrado: { increment: dto.total },
          ultimaCompra: fecha,
        },
      });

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
      where: { supplierId },
      orderBy: { id: 'desc' },
      take: 50,
    });
  }
}
